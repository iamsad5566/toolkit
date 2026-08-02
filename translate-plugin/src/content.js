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
   marker only becomes obvious once the pointer is actually on the paragraph.
   The highlight hangs off [data-kbr-active] rather than :hover: Kobo covers the
   chapter frame with a transparent hit layer, so the paragraph itself never
   matches :hover and a CSS-only rule would simply never fire. */
.kbr-hover-anchor {
  cursor: help;
  text-decoration-line: underline;
  text-decoration-color: rgba(120, 140, 200, 0.38);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.22em;
  transition: text-decoration-color 0.18s ease;
}
.kbr-hover-anchor[data-kbr-pending] {
  text-decoration-style: dotted;
}
.kbr-hover-anchor[data-kbr-active] {
  text-decoration-color: rgba(120, 140, 200, 0.85);
}
/* The highlight is painted line by line in the top document rather than as a
   background on the paragraph. A paragraph is a block, so a background covers
   the first line's indent and the empty tail of the last line — a rectangle
   that misses both ends of the sentence it is supposed to mark. */
.kbr-hover-marks {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.16s ease;
}
.kbr-hover-marks.kbr-show {
  opacity: 1;
}
.kbr-hover-mark {
  position: absolute;
  border-radius: 3px;
  background-color: rgba(120, 140, 200, 0.16);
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
/* Positioned with a transform rather than left/top so moving between
   paragraphs is one interpolated property — the bubble glides to the next
   paragraph instead of teleporting — and so the entrance can ride the same
   transition. */
.kbr-hover-bubble {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2147483647;
  max-width: min(34em, 78vw);
  padding: 0.72em 0.95em;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(42, 46, 60, 0.97), rgba(24, 27, 36, 0.97));
  color: #eef1f7;
  font-size: 15px;
  line-height: 1.68;
  letter-spacing: 0.01em;
  font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
  text-wrap: pretty;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.24), 0 12px 34px -10px rgba(0, 0, 0, 0.55);
  -webkit-backdrop-filter: blur(10px) saturate(140%);
  backdrop-filter: blur(10px) saturate(140%);
  pointer-events: none;
  opacity: 0;
  transform: translate3d(var(--kbr-x, 0px), calc(var(--kbr-y, 0px) + 6px), 0) scale(0.985);
  transform-origin: var(--kbr-arrow, 50%) var(--kbr-origin-y, 0%);
  transition: opacity 0.16s ease, transform 0.22s cubic-bezier(0.2, 0.8, 0.3, 1);
  will-change: transform, opacity;
}
.kbr-hover-bubble.kbr-show {
  opacity: 1;
  transform: translate3d(var(--kbr-x, 0px), var(--kbr-y, 0px), 0) scale(1);
}
/* The caret lives on the bubble, so the clipping for over-long translations
   has to happen on an inner box or it would cut the caret off too. */
.kbr-hover-bubble-body {
  max-height: 42vh;
  overflow: hidden;
}
.kbr-hover-bubble-body.kbr-clipped {
  -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 2.4em), transparent);
  mask-image: linear-gradient(to bottom, #000 calc(100% - 2.4em), transparent);
}
.kbr-hover-bubble::after {
  content: "";
  position: absolute;
  left: var(--kbr-arrow, 50%);
  width: 10px;
  height: 10px;
  margin-left: -5px;
  border-radius: 2px;
  transform: rotate(45deg);
}
.kbr-hover-bubble[data-kbr-placement="below"]::after {
  top: -5px;
  background: rgba(42, 46, 60, 0.97);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  border-left: 1px solid rgba(255, 255, 255, 0.1);
}
.kbr-hover-bubble[data-kbr-placement="above"]::after {
  bottom: -5px;
  background: rgba(24, 27, 36, 0.97);
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
@media (prefers-reduced-motion: reduce) {
  .kbr-hover-bubble { transition: opacity 0.01s linear; }
  .kbr-hover-anchor { transition: none; }
  .kbr-loading-pulse { animation: none; opacity: 0.7; }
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

/**
 * Height the translation is likely to need, in px.
 *
 * Used to reserve the space up front. Without it every paragraph reflows twice
 * — once for the one-line placeholder, once when the real text lands — and in a
 * reader that paginates by column, each reflow shoves the sentence you are
 * reading onto a different page. The estimate deliberately leans low: coming up
 * short costs a small nudge, overshooting leaves a visible hole in the page.
 */
const CJK_SCRIPTS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function estimateHeight(el) {
  const win = el.ownerDocument.defaultView;
  const width = el.getBoundingClientRect().width;
  if (!win || width < 40) return 0;

  const font = (parseFloat(win.getComputedStyle(el).fontSize) || 16) * 0.94; // .kbr-translation
  const text = el.textContent.trim();
  const cjkSource = CJK_SCRIPTS.test(text);
  const cjkTarget = settings.target.startsWith('zh') || settings.target === 'ja';

  // A Latin source collapses to roughly half as many CJK characters; the
  // reverse expands. CJK sets about one character per em, Latin about half.
  const ratio = cjkTarget ? (cjkSource ? 0.95 : 0.45) : cjkSource ? 2.0 : 1.05;
  const perLine = Math.max(6, Math.floor((width - font * 0.6) / (font * (cjkTarget ? 1 : 0.52))));
  const lines = Math.max(1, Math.ceil((text.length * ratio) / perLine));
  return Math.round(lines * font * 1.55); // 1.55 = .kbr-translation line-height
}

function renderLoadingBelow(el) {
  if (settings.layout !== 'below') return;
  if (el.nextElementSibling && el.nextElementSibling.classList.contains('kbr-loading')) return;
  const node = el.ownerDocument.createElement('div');
  node.className = `${TRANSLATION_CLASS} kbr-loading`;
  node.innerHTML = `<span class="kbr-loading-pulse">📖 譯文生成中…</span>`;

  const reserved = estimateHeight(el);
  if (reserved) node.style.minHeight = `${reserved}px`;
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
  el.removeAttribute('data-kbr-pending');
  el.dataset.kbrTranslation = translated;
  refreshBubble(el); // the reader may be hovering it right now, waiting
}

/**
 * Mark the paragraph the moment it is queued, not when the answer arrives.
 * Hovering a paragraph that is still in flight otherwise looks identical to
 * hovering one the extension decided to skip.
 */
function markHoverPending(el) {
  if (settings.layout !== 'hover') return;
  el.classList.add('kbr-hover-anchor');
  el.setAttribute('data-kbr-pending', '');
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
const HOVER_SHOW_DELAY = 90; // sweeping the pointer across a page shouldn't strobe
const HOVER_HIDE_DELAY = 130; // and the gap between two lines shouldn't blink it out
const BUBBLE_GAP = 10; // between the paragraph and the bubble
const BUBBLE_EDGE = 10; // between the bubble and the viewport

let bubble = null;
let bubbleBody = null;
let bubbleBox = { x: 0, w: 0 };
let hoverAnchor = null;
let hoverOffset = { x: 0, y: 0 };
let hoverShown = false;
let hoverQueued = false;
let showTimer = 0;
let hideTimer = 0;
let pointerX = 0;

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, Math.max(min, max)));
}

function ensureBubble() {
  if (bubble && bubble.isConnected) return bubble;
  injectStyles(document);
  bubble = document.createElement('div');
  bubble.className = 'kbr-hover-bubble';
  bubbleBody = document.createElement('div');
  bubbleBody.className = 'kbr-hover-bubble-body';
  bubble.appendChild(bubbleBody);
  document.body.appendChild(bubble);
  return bubble;
}

const MARK_PAD_X = 1.5;
const MARK_PAD_Y = 2;
const MAX_MARKS = 200; // a chapter-long <li> shouldn't spray hundreds of nodes

let marksLayer = null;

function ensureMarks() {
  if (marksLayer && marksLayer.isConnected) return marksLayer;
  injectStyles(document);
  marksLayer = document.createElement('div');
  marksLayer.className = 'kbr-hover-marks';
  document.body.appendChild(marksLayer);
  return marksLayer;
}

/**
 * Collapse the range's rects into one per line.
 *
 * getClientRects() returns a rect per text run, so a line broken by an <em> or
 * a <span> comes back in pieces; drawn separately they overlap at the seams and
 * the tint doubles up into visible bars. Merging needs the horizontal test as
 * well as the vertical one: a paragraph that spans a column break has lines at
 * the same height in both columns, and those must stay apart.
 */
function mergeLineRects(rects) {
  const lines = [];

  for (const rect of rects) {
    if (rect.width < 1 || rect.height < 1) continue;

    const line = lines.find(
      (candidate) =>
        Math.abs(candidate.top - rect.top) < 2 &&
        Math.abs(candidate.bottom - rect.bottom) < 2 &&
        rect.left <= candidate.right + 4 &&
        rect.right >= candidate.left - 4
    );

    if (!line) {
      if (lines.length >= MAX_MARKS) break;
      lines.push({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right });
      continue;
    }
    line.top = Math.min(line.top, rect.top);
    line.bottom = Math.max(line.bottom, rect.bottom);
    line.left = Math.min(line.left, rect.left);
    line.right = Math.max(line.right, rect.right);
  }

  return lines;
}

function drawMarks(anchor, offset) {
  const layer = ensureMarks();
  const range = anchor.ownerDocument.createRange();
  range.selectNodeContents(anchor);
  const lines = mergeLineRects(range.getClientRects());

  layer.replaceChildren(
    ...lines.map((line) => {
      const mark = document.createElement('div');
      mark.className = 'kbr-hover-mark';
      mark.style.left = `${line.left + offset.x - MARK_PAD_X}px`;
      mark.style.top = `${line.top + offset.y - MARK_PAD_Y}px`;
      mark.style.width = `${line.right - line.left + MARK_PAD_X * 2}px`;
      mark.style.height = `${line.bottom - line.top + MARK_PAD_Y * 2}px`;
      return mark;
    })
  );
  layer.classList.add('kbr-show');
}

/** Fade out but keep the nodes: they are invisible, and the next hover
 *  replaces them wholesale anyway. */
function clearMarks() {
  if (marksLayer) marksLayer.classList.remove('kbr-show');
}

function setActive(el, on) {
  if (!el || !el.isConnected) return;
  if (on) el.setAttribute('data-kbr-active', '');
  else el.removeAttribute('data-kbr-active');
}

function hideBubble() {
  clearTimeout(showTimer);
  clearTimeout(hideTimer);
  showTimer = 0;
  hideTimer = 0;
  if (bubble) bubble.classList.remove('kbr-show');
  clearMarks();
  setActive(hoverAnchor, false);
  hoverShown = false;
  hoverAnchor = null;
}

/** Leaving an anchor waits a beat: the pointer crossing a line gap, a hyphen,
 *  or the seam between two paragraphs shouldn't cost a full hide/show cycle. */
function scheduleHide() {
  if (!hoverAnchor || hideTimer) return;
  clearTimeout(showTimer);
  showTimer = 0;
  hideTimer = setTimeout(hideBubble, HOVER_HIDE_DELAY);
}

/** Aim the caret at the pointer, clamped inside the bubble's own rounding. */
function pointCaret(x) {
  if (!bubble || !bubbleBox.w) return;
  const local = clamp(Math.round(x - bubbleBox.x), 16, bubbleBox.w - 16);
  bubble.style.setProperty('--kbr-arrow', `${local}px`);
}

function showBubble(anchor, offset) {
  const node = ensureBubble();

  const translated = anchor.dataset.kbrTranslation;
  if (translated) bubbleBody.textContent = translated;
  else bubbleBody.innerHTML = `<span class="kbr-loading-pulse">📖 譯文生成中…</span>`;

  // Measure first: the bubble is laid out even at opacity 0, so its final size
  // is known before it is placed and nothing has to flash to be measured.
  bubbleBody.classList.remove('kbr-clipped');
  const width = node.offsetWidth;
  const height = node.offsetHeight;
  if (bubbleBody.scrollHeight > bubbleBody.clientHeight + 1) {
    bubbleBody.classList.add('kbr-clipped');
  }

  const rect = anchor.getBoundingClientRect();
  const left = rect.left + offset.x;
  const right = rect.right + offset.x;
  const top = rect.top + offset.y;
  const bottom = rect.bottom + offset.y;

  const x = clamp(
    Math.round((left + right) / 2 - width / 2),
    BUBBLE_EDGE,
    window.innerWidth - width - BUBBLE_EDGE
  );

  const roomBelow = window.innerHeight - bottom - BUBBLE_GAP - BUBBLE_EDGE;
  const roomAbove = top - BUBBLE_GAP - BUBBLE_EDGE;
  const placement = height <= roomBelow || roomBelow >= roomAbove ? 'below' : 'above';
  const y = clamp(
    Math.round(placement === 'below' ? bottom + BUBBLE_GAP : top - BUBBLE_GAP - height),
    BUBBLE_EDGE,
    window.innerHeight - height - BUBBLE_EDGE
  );

  node.dataset.kbrPlacement = placement;
  node.style.setProperty('--kbr-x', `${x}px`);
  node.style.setProperty('--kbr-y', `${y}px`);
  node.style.setProperty('--kbr-origin-y', placement === 'above' ? '100%' : '0%');
  bubbleBox = { x, w: width };
  pointCaret(pointerX);

  // Coming from hidden, land the transform before revealing it — otherwise the
  // entrance is a glide from wherever the previous paragraph left the bubble.
  if (!hoverShown) {
    node.style.transition = 'none';
    void node.offsetWidth;
    node.style.transition = '';
  }
  node.classList.add('kbr-show');
  drawMarks(anchor, offset);
  hoverShown = true;
}

/** Redraw in place — used when the translation for the hovered paragraph
 *  arrives while its "生成中" bubble is still open. */
function refreshBubble(el) {
  if (el !== hoverAnchor || !hoverShown) return;
  showBubble(el, hoverOffset);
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
  pointerX = x;

  // The chapter frame is re-rendered wholesale on a page turn, which can take
  // the anchor out from under an open bubble.
  if (hoverAnchor && !hoverAnchor.isConnected) hideBubble();

  const found = anchorAt(x, y);
  if (!found) {
    scheduleHide();
    return;
  }

  clearTimeout(hideTimer);
  hideTimer = 0;
  hoverOffset = found.offset;

  if (found.anchor === hoverAnchor) {
    pointCaret(x); // caret tracks the pointer along a paragraph; bubble stays put
    return;
  }

  setActive(hoverAnchor, false);
  hoverAnchor = found.anchor;
  setActive(hoverAnchor, true);

  // Already open: swap the text and glide across. Cold: wait out the intent
  // delay, so crossing a page doesn't fire a bubble per paragraph on the way.
  if (hoverShown) {
    showBubble(found.anchor, found.offset);
    return;
  }
  clearTimeout(showTimer);
  showTimer = setTimeout(() => {
    showTimer = 0;
    if (hoverAnchor === found.anchor && found.anchor.isConnected) {
      showBubble(found.anchor, found.offset);
    }
  }, HOVER_SHOW_DELAY);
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

  // A page turn, a keyboard shortcut or a scroll moves the text out from under
  // the bubble; leaving it floating over the new page is worse than losing it.
  doc.addEventListener('click', hideBubble, { passive: true });
  doc.addEventListener('keydown', hideBubble, { passive: true });
  doc.addEventListener('wheel', hideBubble, { passive: true });
  doc.addEventListener('scroll', hideBubble, { passive: true, capture: true });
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
  markHoverPending(el);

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

    // Hover mode has no place to put a retry counter, so say something only
    // once retrying is over — until then the dotted "pending" underline is the
    // honest state.
    if (settings.layout === 'hover' && attempts >= MAX_ATTEMPTS) {
      el.removeAttribute('data-kbr-pending');
      el.dataset.kbrTranslation = `⚠️ 翻譯失敗：${response?.error || '模型回傳空字串'}`;
      refreshBubble(el);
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

// -------------------------------------------------------- repagination ---

/**
 * Kobo measures a chapter once, turns its width into a page count, and from
 * then on paginates by translating the body. Inserting a translation under a
 * paragraph makes that track longer — but the page count doesn't follow, so the
 * extra columns exist in the DOM and are simply unreachable: the tail of the
 * chapter goes missing, which is exactly the symptom of `below` mode.
 *
 * There is no API to ask the reader to re-measure, so nudge the two signals any
 * paginator listens to: a real size change on the frame element, which fires
 * ResizeObserver and the frame's own resize event, and a resize on the top
 * window. If Kobo listens to neither this is a no-op — it can't make things
 * worse, and the manual button in the popup runs the same path on demand.
 *
 * Fired only when the column count actually crossed a boundary. Every nudge
 * costs a full reflow of the chapter, and content that still fits inside the
 * pages the reader already knows about has nothing to gain from one.
 */
const REPAGINATE_DELAY = 900;
const columnsSeen = new WeakMap(); // doc -> column count as of the last nudge
const repaginateTimers = new WeakMap();
let resizeSettleUntil = 0;

function columnCount(doc) {
  const page = doc.defaultView?.innerWidth || 0;
  if (!page || !doc.body) return 0;
  const track = Math.max(doc.body.scrollWidth, doc.documentElement.scrollWidth);
  return Math.ceil(track / page);
}

function watchLayoutGrowth(doc) {
  if (settings.layout !== 'below') return;
  const columns = columnCount(doc);
  if (!columns) return;

  const seen = columnsSeen.get(doc);
  // A window resize repaginates the chapter on its own; re-baseline against the
  // new geometry instead of chasing it with a nudge of our own.
  if (seen === undefined || Date.now() < resizeSettleUntil) {
    columnsSeen.set(doc, columns);
    return;
  }
  if (columns <= seen) return;

  columnsSeen.set(doc, columns);
  clearTimeout(repaginateTimers.get(doc));
  repaginateTimers.set(doc, setTimeout(() => repaginate(doc), REPAGINATE_DELAY));
}

function repaginate(doc) {
  const win = doc.defaultView;
  if (!win) return;

  let frame;
  try {
    frame = win.frameElement;
  } catch {
    return;
  }
  if (!frame) return;

  const width = frame.getBoundingClientRect().width;
  if (width < 2) return;

  // A synthetic resize event alone would be ignored by an observer-based
  // paginator, so change the box for real and put it back a frame later.
  const inline = frame.style.width;
  frame.style.width = `${width - 1}px`;
  resizeSettleUntil = Date.now() + 1500;

  requestAnimationFrame(() => {
    frame.style.width = inline;
    requestAnimationFrame(() => {
      try {
        win.dispatchEvent(new Event('resize'));
      } catch {
        /* frame went away mid-nudge */
      }
      window.dispatchEvent(new Event('resize'));
      resizeSettleUntil = Date.now() + 1500;
      console.info(`[kbr] chapter now ${columnCount(doc)} columns — asked the reader to re-measure`);
    });
  });
}

function repaginateVisibleFrames() {
  for (const doc of collectDocuments(document)) {
    if (doc === document) continue;
    if (isFrameOnScreen(doc)) repaginate(doc);
  }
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

    // Translations land asynchronously, so the frame is measured every tick
    // rather than only on the ticks that queued work.
    watchLayoutGrowth(doc);
  }
}

function startScheduler() {
  watchPointer(document); // Kobo's page-turn overlay lives in the top frame
  window.addEventListener('resize', () => {
    resizeSettleUntil = Date.now() + 1500;
    hideBubble();
  }, { passive: true });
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
    el.removeAttribute('data-kbr-pending');
    el.removeAttribute('data-kbr-active');
    delete el.dataset.kbrTranslation;
    el.classList.remove(TRANSLATION_CLASS, 'kbr-hover-anchor');
  }
  hideBubble();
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

  // Manual escape hatch for the pagination nudge: if the reader still shows a
  // stale page count, this asks it to re-measure without reloading the book.
  if (msg?.type === 'repaginate') {
    repaginateVisibleFrames();
    sendResponse({ ok: true });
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
