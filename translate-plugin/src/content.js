/**
 * Kobo Bilingual Reader — content script.
 *
 * Runs in the top frame and in every book-content frame. The Kobo web reader
 * renders each chapter into its own iframe, so the same logic has to work
 * against an arbitrary document: attach(doc) is the entry point for both.
 */

const BLOCK_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, dd, figcaption, td';
const MIN_CHARS = 2;
const MARK = 'data-kbr-state'; // 'pending' | 'done' | 'failed'
const TRANSLATION_CLASS = 'kbr-translation';

const STYLES = `
.${TRANSLATION_CLASS} {
  display: block;
  margin: 0.25em 0 0.9em;
  padding-left: 0.6em;
  border-left: 2px solid rgba(120, 140, 200, 0.45);
  color: rgba(70, 90, 140, 0.95);
  font-size: 0.94em;
  line-height: 1.55;
  font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
}
.${TRANSLATION_CLASS}[data-kbr-error] {
  color: rgba(180, 70, 70, 0.9);
  border-left-color: rgba(180, 70, 70, 0.5);
  font-style: italic;
}
.kbr-loading {
  color: rgba(120, 140, 200, 0.85);
  font-style: italic;
}
.kbr-loading-pulse {
  display: inline-block;
  animation: kbrPulse 1.4s infinite ease-in-out;
}
@keyframes kbrPulse {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 1.0; }
}
[${MARK}="pending"] { opacity: 0.85; transition: opacity 0.2s; }

/* Kept deliberately faint so it doesn't fight the book's typography — the
   marker only becomes obvious once the pointer is actually on the paragraph. */
.kbr-hover-anchor {
  cursor: help;
  text-decoration: underline dotted rgba(120, 140, 200, 0.4);
  text-underline-offset: 0.22em;
  text-decoration-thickness: 1px;
  transition: background-color 0.15s;
}
.kbr-hover-anchor:hover {
  background-color: rgba(120, 140, 200, 0.12);
  text-decoration-color: rgba(120, 140, 200, 0.75);
}
.kbr-toast {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 2147483647;
  padding: 0.55em 1em;
  border-radius: 999px;
  background: rgba(28, 32, 44, 0.94);
  color: #f2f4f8;
  font-size: 13px;
  font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3);
  pointer-events: none;
}
.kbr-hover-bubble {
  position: fixed;
  z-index: 2147483647;
  max-width: min(38em, 80vw);
  padding: 0.6em 0.85em;
  border-radius: 8px;
  background: rgba(28, 32, 44, 0.96);
  color: #f2f4f8;
  font-size: 15px;
  line-height: 1.6;
  font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
  pointer-events: none;
}
`;

let settings = { enabled: true, target: 'zh-TW', source: 'auto', layout: 'below', engine: 'auto' };
const attached = new WeakSet();

// ---------------------------------------------------------------- styles ---

function injectStyles(doc) {
  if (doc.getElementById('kbr-styles')) return;
  const style = doc.createElement('style');
  style.id = 'kbr-styles';
  style.textContent = STYLES;
  (doc.head || doc.documentElement).appendChild(style);
}

// ------------------------------------------------------------ candidates ---

const RETRY_DELAY = 8000;
const MAX_ATTEMPTS = 5;
const PENDING_TIMEOUT = 95000;
// Ollama serialises batches, so a paragraph near the end of a freshly opened
// chapter legitimately waits out several batches ahead of it. Giving up at 95s
// would re-queue work that is still coming, doubling the load that caused the
// wait in the first place.
const OLLAMA_PENDING_TIMEOUT = 300000;

function pendingTimeout() {
  return settings.engine === 'ollama' ? OLLAMA_PENDING_TIMEOUT : PENDING_TIMEOUT;
}

/**
 * Neither 'failed' nor 'pending' may be terminal.
 *
 * 'failed' is obvious — a transient block must not leave a permanent hole.
 * 'pending' is the subtle one: if the service worker is torn down mid-request
 * the response never arrives, the mark never advances, and isCandidate() skips
 * that paragraph forever. Those stuck marks accumulate until the whole chapter
 * looks dead.
 */
function reclaim(el) {
  const state = el.getAttribute(MARK);

  if (state === 'pending') {
    if (Date.now() - Number(el.dataset.kbrSince || 0) < pendingTimeout()) return false;
    el.removeAttribute(MARK);
    return true;
  }

  if (state !== 'failed') return false;
  if (Number(el.dataset.kbrAttempts || 0) >= MAX_ATTEMPTS) return false;
  if (Date.now() < Number(el.dataset.kbrRetryAt || 0)) return false;

  el.removeAttribute(MARK);
  const note = el.nextElementSibling;
  if (note && note.hasAttribute && note.hasAttribute('data-kbr-error')) note.remove();
  return true;
}

function isCandidate(el) {
  if (el.hasAttribute(MARK) && !reclaim(el)) return false;
  if (el.classList.contains(TRANSLATION_CLASS)) return false;
  if (el.closest(`.${TRANSLATION_CLASS}`)) return false;

  // Skip containers whose text belongs to a nested block we'll handle instead.
  if (el.querySelector(BLOCK_SELECTOR)) return false;

  const text = el.textContent.trim();
  if (text.length < MIN_CHARS) return false;
  if (!/\p{L}/u.test(text)) return false; // page numbers, separators, ornaments

  // Some Japanese EPUBs ship obfuscated/subsetted fonts, so textContent comes
  // out as replacement chars and stray Jamo rather than readable text. Sending
  // that to a translator is pure waste.
  if (text.includes('�')) return false;
  if (/[ᄀ-ᇿ-]/.test(text)) return false;

  // Already Chinese — nothing to do.
  const han = (text.match(/\p{Script=Han}/gu) || []).length;
  if (han / text.length > 0.3) return false;

  return true;
}

function renderLoadingBelow(el) {
  if (settings.layout !== 'below') return;
  if (el.nextElementSibling && el.nextElementSibling.classList.contains('kbr-loading')) return;
  const node = el.ownerDocument.createElement('div');
  node.className = `${TRANSLATION_CLASS} kbr-loading`;
  node.innerHTML = `<span class="kbr-loading-pulse">📖 譯文生成中…</span>`;
  el.insertAdjacentElement('afterend', node);
}

function clearLoadingBelow(el) {
  if (el.nextElementSibling && el.nextElementSibling.classList.contains('kbr-loading')) {
    el.nextElementSibling.remove();
  }
}

function renderBelow(el, translated) {
  clearLoadingBelow(el);
  const node = el.ownerDocument.createElement('div');
  node.className = TRANSLATION_CLASS;
  node.textContent = translated;
  el.insertAdjacentElement('afterend', node);
}

function renderReplace(el, translated) {
  if (!el.dataset.kbrOriginal) el.dataset.kbrOriginal = el.innerHTML;
  el.textContent = translated;
  el.classList.add(TRANSLATION_CLASS);
}

/**
 * Hover mode stores the translation on the element and lets the shared hover
 * layer do the rest. Nothing is bound per-element: inside the reader Kobo
 * covers the chapter frame with a transparent hit layer for page turns, so
 * mouseenter on a paragraph never fires.
 */
function renderHover(el, translated) {
  el.classList.add('kbr-hover-anchor');
  el.dataset.kbrTranslation = translated;
}

function render(el, translated) {
  if (settings.layout === 'replace') return renderReplace(el, translated);
  if (settings.layout === 'hover') return renderHover(el, translated);
  return renderBelow(el, translated);
}

// ----------------------------------------------------------- hover layer ---

/**
 * The bubble lives in the top document, never in the chapter frame. Kobo
 * paginates by transforming the frame's body, and a transformed ancestor makes
 * `position: fixed` resolve against that ancestor instead of the viewport —
 * a bubble appended inside the frame gets shifted off-screen and then clipped
 * by the frame's overflow.
 */
let bubble = null;
let hoverAnchor = null;
let hoverQueued = false;

function ensureBubble() {
  if (bubble && bubble.isConnected) return bubble;
  injectStyles(document);
  bubble = document.createElement('div');
  bubble.className = 'kbr-hover-bubble';
  bubble.style.display = 'none';
  document.body.appendChild(bubble);
  return bubble;
}

function hideBubble() {
  if (bubble) bubble.style.display = 'none';
  hoverAnchor = null;
}

/** Offset of a document's frame chain relative to the top viewport. */
function frameOffset(doc) {
  let x = 0;
  let y = 0;
  let win = doc.defaultView;

  while (win && win !== window) {
    let frame;
    try {
      frame = win.frameElement;
    } catch {
      break;
    }
    if (!frame) break;
    const rect = frame.getBoundingClientRect();
    x += rect.left;
    y += rect.top;
    win = frame.ownerDocument.defaultView;
  }
  return { x, y };
}

/** Find the translated paragraph under a point given in top-viewport coords. */
function anchorAt(x, y) {
  for (const doc of collectDocuments(document)) {
    if (doc === document) continue;
    if (!isFrameOnScreen(doc)) continue;

    const { x: ox, y: oy } = frameOffset(doc);
    const win = doc.defaultView;
    if (x < ox || y < oy || x > ox + win.innerWidth || y > oy + win.innerHeight) continue;

    const hit = doc.elementFromPoint(x - ox, y - oy);
    const anchor = hit && hit.closest ? hit.closest('.kbr-hover-anchor') : null;
    if (anchor) return { anchor, offset: { x: ox, y: oy } };
  }
  return null;
}

function updateHover(x, y) {
  if (settings.layout !== 'hover') return;

  const found = anchorAt(x, y);
  if (!found) {
    if (hoverAnchor) hideBubble();
    return;
  }
  if (found.anchor === hoverAnchor) return;
  hoverAnchor = found.anchor;

  const node = ensureBubble();
  node.textContent = found.anchor.dataset.kbrTranslation || '';
  node.style.display = 'block';

  const rect = found.anchor.getBoundingClientRect();
  const left = rect.left + found.offset.x;
  const bottom = rect.bottom + found.offset.y;
  const top = rect.top + found.offset.y;

  node.style.left = `${Math.max(8, Math.min(left, window.innerWidth - node.offsetWidth - 8))}px`;
  node.style.top = `${
    bottom + 8 + node.offsetHeight > window.innerHeight
      ? Math.max(8, top - node.offsetHeight - 8)
      : bottom + 8
  }px`;
}

/**
 * Listen on every document. Whichever layer actually receives the pointer —
 * Kobo's hit overlay in the top frame, or the chapter frame itself — the
 * coordinates get normalised to the top viewport and resolved the same way.
 */
function watchPointer(doc) {
  const onMove = (event) => {
    if (hoverQueued) return;
    hoverQueued = true;
    requestAnimationFrame(() => {
      hoverQueued = false;
      const { x, y } = frameOffset(doc);
      updateHover(event.clientX + x, event.clientY + y);
    });
  };

  doc.addEventListener('mousemove', onMove, { passive: true });
  doc.addEventListener('mouseleave', hideBubble, { passive: true });
}

// ---------------------------------------------------------- local engine ---

/**
 * Chrome's built-in on-device translator. When present it serves the whole book
 * without an LLM — the model runs locally, so there is no key, no quota, and no
 * network call at all.
 *
 * It lives in the content script rather than the service worker deliberately:
 * a worker teardown mid-request is what stranded paragraphs in 'pending', and
 * it would also throw away the loaded model on every idle timeout.
 */
const LANG_TAGS = { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans' };

const MIN_DETECT_CHARS = 120;

let localDisabled = false;
let needsUserGesture = null; // pair key awaiting a download click in the popup
let detectedSource = null;
let detector = null;
let detectSamples = [];
const translators = new Map(); // "src->tgt" -> Promise<Translator|null>
const localCache = new Map();

function localEngineAvailable() {
  return !localDisabled && typeof Translator !== 'undefined';
}

function toTag(lang) {
  return LANG_TAGS[lang] || lang;
}

/**
 * Detect the book's language once, but not from the first paragraph alone —
 * front matter is often in a different language from the body (a Japanese book
 * commonly opens with an English copyright page). Accumulate samples until
 * there's enough text to be confident, then lock the answer in.
 */
async function resolveSource(text) {
  if (settings.source !== 'auto') return toTag(settings.source);
  if (detectedSource) return detectedSource;
  if (typeof LanguageDetector === 'undefined') return 'en';

  detectSamples.push(text);
  const combined = detectSamples.join(' ');

  try {
    detector = detector || (await LanguageDetector.create());
    const [best] = await detector.detect(combined);
    if (!best) return null;

    // Only commit once the sample is long enough AND the model is confident.
    // Until then serve the provisional guess without caching it.
    if (combined.length >= MIN_DETECT_CHARS && best.confidence > 0.5) {
      detectedSource = best.detectedLanguage;
      detectSamples = [];
      return detectedSource;
    }
    return best.confidence > 0.5 ? best.detectedLanguage : null;
  } catch {
    return null;
  }
}

/**
 * One translator per language pair, kept alive. Books quote other languages,
 * and rebuilding the instance on every switch would reload the model each time.
 */
async function getLocalTranslator(source, target) {
  const key = `${source}->${target}`;
  if (translators.has(key)) return translators.get(key);

  const pending = (async () => {
    const pair = { sourceLanguage: source, targetLanguage: target };
    const state = await Translator.availability(pair);
    if (state === 'unavailable') return null;

    if (state !== 'available') showToast(`正在下載翻譯模型（${key}）…`);
    const instance = await Translator.create({
      ...pair,
      monitor(monitor) {
        monitor.addEventListener('downloadprogress', (event) => {
          const pct = Math.round((event.loaded || 0) * 100);
          showToast(pct >= 100 ? '翻譯模型就緒' : `正在下載翻譯模型… ${pct}%`, pct >= 100);
        });
      }
    });
    showToast('翻譯模型就緒', true);
    return instance;
  })().catch((err) => {
    console.warn(`[kbr] local translator unavailable (${key}):`, err.message);
    translators.delete(key);

    // Chrome refuses to start a model download without a user gesture, which a
    // content script can never have. Falling through to the network here is
    // wasteful rather than helpful: the free local model is one click away,
    // while every fallback left is a paid or slow LLM call.
    if (/user gesture/i.test(err.message)) {
      needsUserGesture = key;
      showToast(`需要下載本機模型（${key}）：請點擴充功能圖示 → 下載本機翻譯模型`);
    } else {
      showToast(`本機模型 ${key} 無法載入，改用 LLM 翻譯`, true);
    }
    return null;
  });

  translators.set(key, pending);
  return pending;
}

/** Returns the translated string, or null if the local engine can't serve it. */
async function translateLocally(text) {
  if (!localEngineAvailable()) return null;

  const target = toTag(settings.target);
  const source = await resolveSource(text);
  if (!source || source === target) return null;

  const key = `${source}|${target}|${text}`;
  if (localCache.has(key)) return localCache.get(key);

  const translator = await getLocalTranslator(source, target);
  if (!translator) return null;

  const result = await translator.translate(text);
  if (localCache.size > 4000) localCache.clear();
  localCache.set(key, result);
  return result;
}

// ------------------------------------------------------------------ toast --

let toastEl = null;
let toastTimer = 0;

function showToast(message, autoHide = false) {
  const doc = window.top === window ? document : null;
  if (!doc || !doc.body) return;

  if (!toastEl || !toastEl.isConnected) {
    injectStyles(doc);
    toastEl = doc.createElement('div');
    toastEl.className = 'kbr-toast';
    doc.body.appendChild(toastEl);
  }
  toastEl.textContent = message;
  toastEl.style.display = 'block';

  clearTimeout(toastTimer);
  if (autoHide) {
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.style.display = 'none';
    }, 2500);
  }
}

// ----------------------------------------------------------- translation ---

async function translateElement(el) {
  if (el.hasAttribute(MARK)) return;
  el.setAttribute(MARK, 'pending');
  el.dataset.kbrSince = String(Date.now()); // lets reclaim() free a stuck request
  renderLoadingBelow(el);

  const text = el.textContent.replace(/\s+/g, ' ').trim();

  // On-device model runs here in the content script; every other engine is a
  // network call and lives in the service worker (see background.js).
  if (settings.engine === 'local' || settings.engine === 'auto') {
    try {
      const local = await translateLocally(text);
      if (local) {
        el.setAttribute(MARK, 'done');
        el.dataset.kbrEngine = 'local';
        render(el, local);
        return;
      }
    } catch (err) {
      console.warn('[kbr] local translate failed, falling back:', err.message);
    }
    // Waiting on a click in the popup — the download is one click away, so
    // don't spend a paid LLM call on a paragraph the local model will serve.
    if (settings.engine === 'local' || needsUserGesture) {
      clearLoadingBelow(el);
      el.setAttribute(MARK, 'failed');
      el.dataset.kbrRetryAt = String(Date.now() + RETRY_DELAY);
      return;
    }
  }

  let response;
  try {
    // sendMessage can hang indefinitely if the service worker is torn down
    // while the request is in flight, so impose our own deadline.
    response = await Promise.race([
      chrome.runtime.sendMessage({ type: 'translate', text }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), pendingTimeout()))
    ]);
  } catch {
    // Extension reloaded, or the worker never answered. Let it be retried.
    clearLoadingBelow(el);
    el.removeAttribute(MARK);
    return;
  }

  if (!response || response.error || !response.text || !response.text.trim()) {
    const attempts = Number(el.dataset.kbrAttempts || 0) + 1;
    el.dataset.kbrAttempts = String(attempts);
    el.dataset.kbrRetryAt = String(Date.now() + RETRY_DELAY * attempts);
    el.setAttribute(MARK, 'failed');

    if (settings.layout === 'below') {
      let node = el.nextElementSibling;
      if (!node || !node.classList.contains(TRANSLATION_CLASS)) {
        node = el.ownerDocument.createElement('div');
        node.className = `${TRANSLATION_CLASS} kbr-loading`;
        el.insertAdjacentElement('afterend', node);
      }
      if (attempts >= MAX_ATTEMPTS) {
        node.setAttribute('data-kbr-error', '');
        node.textContent = `[翻譯失敗] ${response?.error || '無效譯文或模型回傳空字串'}`;
      } else {
        node.className = `${TRANSLATION_CLASS} kbr-loading`;
        node.innerHTML = `<span class="kbr-loading-pulse">⚠️ 譯文重試中 (${attempts}/${MAX_ATTEMPTS})…</span>`;
      }
    }
    return;
  }

  el.setAttribute(MARK, 'done');
  el.dataset.kbrEngine = response.engine || settings.engine;
  render(el, response.text);
}

// ------------------------------------------------------------- scheduling --

/**
 * Kobo pre-renders EVERY chapter into its own blob: iframe and shows only the
 * current one. That rules out IntersectionObserver: inside a hidden iframe the
 * viewport is 0x0, so nothing ever reports as intersecting and 11 of 12
 * chapters would never translate.
 *
 * Instead the top frame polls the frame tree and asks a different question —
 * "is this frame the one currently on screen?" — which it answers from the
 * parent document, where the iframe element has a real box.
 */
const POLL_INTERVAL = 800;
const MAX_PER_TICK = 25; // keeps a fast chapter-flip from flooding the queue

function isFrameOnScreen(doc) {
  const win = doc.defaultView;
  if (!win) return false;

  let frame;
  try {
    frame = win.frameElement;
  } catch {
    return false;
  }
  if (!frame) return true; // top document

  const parentWin = frame.ownerDocument.defaultView;
  const style = parentWin.getComputedStyle(frame);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (parseFloat(style.opacity) === 0) return false;

  const rect = frame.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return false;

  return (
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < parentWin.innerHeight &&
    rect.left < parentWin.innerWidth
  );
}

/** Depth-first walk of every same-origin document reachable from `doc`. */
function collectDocuments(doc, found = []) {
  found.push(doc);
  for (const frame of doc.querySelectorAll('iframe, frame')) {
    let inner = null;
    try {
      inner = frame.contentDocument;
    } catch {
      continue; // genuinely cross-origin
    }
    if (inner && inner.body) collectDocuments(inner, found);
  }
  return found;
}

function prepare(doc) {
  if (attached.has(doc)) return;
  attached.add(doc);
  injectStyles(doc);
  watchPointer(doc);
  // Claim the document so a content script running inside that frame knows the
  // top frame is already driving it and stays out of the way.
  doc.documentElement.dataset.kbrDriven = '1';
}

function tick() {
  if (!settings.enabled) return;

  for (const doc of collectDocuments(document)) {
    // The top document is Kobo's own chrome (toolbar, chapter list) — leave it
    // alone, translating the UI is noise.
    if (doc === document) continue;
    if (!isFrameOnScreen(doc)) continue;

    prepare(doc);

    // A chapter frame is one long horizontal track — tens of thousands of
    // pixels wide, holding every page of the chapter at once. Translating the
    // whole frame means translating the entire chapter up front — expensive on
    // a paid API and slow on Ollama, and most of it is never read in this
    // session. Restrict it to the page on screen plus a screen of lookahead.
    const offset = frameOffset(doc);
    const padX = window.innerWidth * 1.2;
    const padY = window.innerHeight * 1.2;

    let sent = 0;
    for (const el of doc.querySelectorAll(BLOCK_SELECTOR)) {
      if (sent >= MAX_PER_TICK) break;
      if (!isCandidate(el)) continue;

      const rect = el.getBoundingClientRect();
      const left = rect.left + offset.x;
      const top = rect.top + offset.y;
      if (left + rect.width < -padX || left > window.innerWidth + padX) continue;
      if (top + rect.height < -padY || top > window.innerHeight + padY) continue;

      translateElement(el);
      sent++;
    }
  }
}

function startScheduler() {
  watchPointer(document); // Kobo's page-turn overlay lives in the top frame
  tick();
  setInterval(tick, POLL_INTERVAL);
}

// ------------------------------------------------------------------ boot ---

function reset(doc) {
  for (const node of doc.querySelectorAll(`.${TRANSLATION_CLASS}`)) {
    if (node.dataset.kbrOriginal !== undefined) continue;
    node.remove();
  }
  for (const el of doc.querySelectorAll(`[${MARK}]`)) {
    if (el.dataset.kbrOriginal !== undefined) {
      el.innerHTML = el.dataset.kbrOriginal;
      delete el.dataset.kbrOriginal;
    }
    el.removeAttribute(MARK);
    el.classList.remove(TRANSLATION_CLASS, 'kbr-hover-anchor');
  }
}

/** Fallback path: translate this document without asking whether it's on
 *  screen. Only used when the top frame couldn't claim it. */
function selfDriveTick() {
  if (!settings.enabled) return;
  injectStyles(document);

  let sent = 0;
  for (const el of document.querySelectorAll(BLOCK_SELECTOR)) {
    if (sent >= MAX_PER_TICK) break;
    if (!isCandidate(el)) continue;
    translateElement(el);
    sent++;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  // Lets the popup report the pair actually in use instead of assuming English.
  if (msg?.type === 'getStatus') {
    sendResponse({
      isTop: window.top === window,
      hasLocalEngine: typeof Translator !== 'undefined',
      detectedSource,
      pairs: [...translators.keys()]
    });
    return true;
  }

  // The popup finished a download that we weren't allowed to start ourselves.
  if (msg?.type === 'modelReady') {
    needsUserGesture = null;
    translators.clear();
    for (const doc of collectDocuments(document)) {
      for (const el of doc.querySelectorAll(`[${MARK}="failed"]`)) {
        el.removeAttribute(MARK);
        delete el.dataset.kbrAttempts;
        delete el.dataset.kbrRetryAt;
      }
    }
    showToast('本機模型已就緒，重新翻譯中…', true);
    return;
  }

  if (msg?.type !== 'settingsChanged') return;
  const previous = settings;
  settings = msg.settings;

  if (!settings.enabled) {
    for (const doc of collectDocuments(document)) reset(doc);
    return;
  }
  // Target language or layout changed: a reload is the cheapest way to
  // re-render every frame from a clean slate.
  if (previous.target !== settings.target || previous.layout !== settings.layout || !previous.enabled) {
    location.reload();
  }
});

const isTopFrame = window.top === window;

chrome.runtime
  .sendMessage({ type: 'getSettings' })
  .then((loaded) => {
    if (loaded) settings = loaded;
    if (!settings.enabled) return;

    if (isTopFrame) {
      // Stamped so a stale error log is easy to tell apart from a live one.
      const { version } = chrome.runtime.getManifest();
      console.info(
        `[kbr v${version}] ready — engine: ${settings.engine}, ` +
          `local model: ${typeof Translator !== 'undefined' ? 'present' : 'absent'}, ` +
          `target: ${settings.target}, source: ${settings.source}`
      );
      startScheduler();
      return;
    }

    // A frame instance only takes over if the top frame hasn't claimed it —
    // which happens if Kobo ever tightens the sandbox beyond allow-same-origin.
    setTimeout(() => {
      if (document.documentElement.dataset.kbrDriven) return;
      selfDriveTick();
      setInterval(selfDriveTick, POLL_INTERVAL);
    }, 2000);
  })
  .catch(() => {});
