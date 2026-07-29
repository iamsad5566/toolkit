/**
 * Translation providers.
 *
 * Both endpoints are the undocumented ones used by Google's own web/extension
 * clients. They need no API key, but they are rate limited per IP. Keep the
 * call volume low (the content script only translates visible paragraphs and
 * caches everything it gets back).
 */

const GTX_ENDPOINT = 'https://translate.googleapis.com/translate_a/single';
const DICT_ENDPOINT = 'https://clients5.google.com/translate_a/t';

/**
 * Google doesn't answer abuse with 429. It answers with a 302 to
 * google.com/sorry/index — a CAPTCHA wall keyed to your IP. `fetch` follows the
 * redirect silently, so without this check the caller just sees "unexpected
 * token <" and keeps hammering, which extends the block.
 */
export class RateLimitError extends Error {
  constructor() {
    super('Google is blocking this IP (redirected to /sorry/)');
    this.name = 'RateLimitError';
  }
}

function assertNotBlocked(res) {
  if (res.redirected && /\/sorry\//.test(res.url)) throw new RateLimitError();
}

/** Primary: translate_a/single with dj=1, which returns clean JSON. */
async function translateViaGtx(text, source, target) {
  const params = new URLSearchParams({
    client: 'gtx',
    sl: source,
    tl: target,
    dt: 't',
    dj: '1',
    ie: 'UTF-8',
    oe: 'UTF-8'
  });

  // POST so that long paragraphs don't blow the URL length limit.
  const res = await fetch(`${GTX_ENDPOINT}?${params}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: new URLSearchParams({ q: text })
  });

  assertNotBlocked(res);
  if (!res.ok) throw new Error(`gtx ${res.status}`);
  const data = await res.json();
  const sentences = Array.isArray(data.sentences) ? data.sentences : [];
  const translated = sentences.map((s) => s.trans || '').join('');
  if (!translated) throw new Error('gtx empty response');
  return { text: translated, detected: data.src || source };
}

/** Fallback: the endpoint Chrome's built-in translate extension uses. */
async function translateViaDict(text, source, target) {
  const params = new URLSearchParams({
    client: 'dict-chrome-ex',
    sl: source,
    tl: target,
    q: text
  });

  const res = await fetch(`${DICT_ENDPOINT}?${params}`);
  assertNotBlocked(res);
  if (!res.ok) throw new Error(`dict ${res.status}`);
  const data = await res.json();

  // Shape is either [["translated","en"]] or ["translated","en"].
  let translated = '';
  let detected = source;
  if (Array.isArray(data)) {
    const row = Array.isArray(data[0]) ? data[0] : data;
    translated = String(row[0] ?? '');
    detected = String(row[1] ?? source);
  }
  if (!translated) throw new Error('dict empty response');
  return { text: translated, detected };
}

/**
 * Translate a single chunk of text, trying the primary provider first.
 * Throws only if every provider fails.
 */
export async function translate(text, { source = 'auto', target = 'zh-TW' } = {}) {
  const trimmed = text.trim();
  if (!trimmed) return { text: '', detected: source };

  const errors = [];
  for (const provider of [translateViaGtx, translateViaDict]) {
    try {
      return await provider(trimmed, source, target);
    } catch (err) {
      // A CAPTCHA wall is IP-wide: the fallback endpoint is blocked too, and
      // retrying only digs the hole deeper. Surface it immediately.
      if (err instanceof RateLimitError) throw err;
      errors.push(err.message);
    }
  }
  throw new Error(`all providers failed: ${errors.join(' | ')}`);
}
