/**
 * Coalesces per-paragraph translation requests into single LLM calls.
 *
 * The content script asks for one paragraph at a time — that interface suits
 * the machine-translation engines, where each call is cheap and independent.
 * LLMs are the opposite: the system prompt is re-billed on every call, each
 * round trip costs seconds, and a paragraph translated in isolation has no
 * context, so names and register drift from one paragraph to the next.
 *
 * So instead of changing the content script, requests are held for a short
 * window and sent together. Callers still await one promise per paragraph.
 */

import { translateBatch } from './llm.js';

/**
 * Cloud APIs answer in a second or two and take real concurrency, so small
 * batches sent in parallel feel fastest.
 *
 * A local Ollama server is the opposite on both counts. It serves one request
 * at a time by default (OLLAMA_NUM_PARALLEL=1), so anything fired in parallel
 * just queues *inside* Ollama where our timeout can't see it — the 13th batch
 * of a freshly opened chapter waits behind twelve others and dies on the
 * client-side deadline, which looks exactly like a connection failure. And
 * every call re-processes the whole system prompt, so two paragraphs per call
 * spends most of its time on prompt processing rather than translation.
 *
 * Hence: fewer, larger, strictly serialised calls for Ollama.
 */
const LIMITS = {
  ollama: { windowMs: 250, maxBatch: 6, maxChars: 4000, concurrency: 1 },
  default: { windowMs: 80, maxBatch: 2, maxChars: 2000, concurrency: 3 }
};

function limitsFor(config) {
  return LIMITS[config?.provider] || LIMITS.default;
}

let pending = [];
let timer = null;
let nextId = 1;

// ------------------------------------------------------------- concurrency --

let active = 0;
const waitingForSlot = [];

function acquire(limit) {
  if (active < limit) {
    active++;
    return Promise.resolve();
  }
  return new Promise((resolve) => waitingForSlot.push(resolve));
}

function release() {
  const next = waitingForSlot.shift();
  if (next) next(); // hand the slot straight over rather than round-tripping
  else active--;
}

async function flush() {
  timer = null;
  const batch = pending;
  pending = [];
  if (!batch.length) return;

  const config = batch[0].config;
  const items = batch.map((entry) => ({ id: entry.id, text: entry.text }));

  // Queue here, not inside the provider: waiting for a slot happens before the
  // fetch, so the request's own timeout only ever covers real inference time.
  await acquire(limitsFor(config).concurrency);
  try {
    const results = await translateBatch(items, config);
    for (const entry of batch) {
      const text = results.get(entry.id);
      if (text) entry.resolve({ text });
      else entry.resolve({ error: 'model returned no translation for this passage' });
    }
  } catch (err) {
    // One failure fails the whole batch — each paragraph is retried
    // independently by the content script's reclaim logic.
    for (const entry of batch) entry.resolve({ error: err.message });
  } finally {
    release();
  }
}

function scheduleFlush(limits) {
  if (timer) return;
  timer = setTimeout(flush, limits.windowMs);
}

function batchWouldOverflow(text, limits) {
  const chars = pending.reduce((sum, entry) => sum + entry.text.length, 0);
  return pending.length >= limits.maxBatch || chars + text.length > limits.maxChars;
}

/**
 * Queue one paragraph. Resolves with {text} or {error} — never rejects, so a
 * single bad passage can't take down the batch's other callers.
 */
export function enqueue(text, config) {
  return new Promise((resolve) => {
    const limits = limitsFor(config);

    // A config change mid-window would send paragraphs to the wrong provider.
    const configChanged =
      pending.length && JSON.stringify(pending[0].config) !== JSON.stringify(config);

    if (configChanged || batchWouldOverflow(text, limits)) {
      clearTimeout(timer);
      timer = null;
      flush();
    }

    pending.push({ id: nextId++, text, config, resolve });

    if (pending.length >= limits.maxBatch) {
      clearTimeout(timer);
      timer = null;
      flush();
    } else {
      scheduleFlush(limits);
    }
  });
}
