/**
 * Frame diagnostic — paste into the DevTools console on the Kobo reader page
 * while the top frame is selected. Reports every frame in the tree, whether the
 * content script reached it, and why not if it didn't.
 */
(() => {
  const report = [];

  // Mirrors isFrameOnScreen() in content.js — this is what decides whether a
  // chapter frame gets translated, so it's the first thing to check.
  const onScreen = (doc) => {
    const win = doc.defaultView;
    if (!win) return false;
    let frame;
    try {
      frame = win.frameElement;
    } catch {
      return 'frameElement blocked';
    }
    if (!frame) return 'top';
    const parentWin = frame.ownerDocument.defaultView;
    const style = parentWin.getComputedStyle(frame);
    if (style.display === 'none') return 'no: display none';
    if (style.visibility === 'hidden') return 'no: visibility hidden';
    if (parseFloat(style.opacity) === 0) return 'no: opacity 0';
    const rect = frame.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return `no: ${Math.round(rect.width)}x${Math.round(rect.height)}`;
    const inView =
      rect.bottom > 0 && rect.right > 0 &&
      rect.top < parentWin.innerHeight && rect.left < parentWin.innerWidth;
    return inView ? 'yes' : `no: offscreen (top ${Math.round(rect.top)}, left ${Math.round(rect.left)})`;
  };

  const describe = (doc, path) => {
    report.push({
      frame: path,
      url: (doc.location && doc.location.href || '').slice(0, 140),
      paragraphs: doc.querySelectorAll('p').length,
      blocks: doc.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote').length,
      onScreen: onScreen(doc),
      driven: doc.documentElement.dataset.kbrDriven === '1',
      styled: !!doc.getElementById('kbr-styles'),
      done: doc.querySelectorAll('[data-kbr-state="done"]').length,
      failed: doc.querySelectorAll('[data-kbr-state="failed"]').length,
      pending: doc.querySelectorAll('[data-kbr-state="pending"]').length,
      viaLocal: doc.querySelectorAll('[data-kbr-engine="local"]').length,
      viaLlm: doc.querySelectorAll('[data-kbr-engine="llm"]').length,
      viaOllama: doc.querySelectorAll('[data-kbr-engine="ollama"]').length,
      sample: (doc.body ? doc.body.innerText || '' : '').trim().slice(0, 80)
    });

    doc.querySelectorAll('iframe, frame').forEach((frame, i) => {
      const childPath = `${path} > ${frame.tagName.toLowerCase()}[${i}]`;
      const meta = {
        frame: childPath,
        src: (frame.getAttribute('src') || (frame.hasAttribute('srcdoc') ? '(srcdoc)' : '(none)')).slice(0, 140),
        sandbox: frame.getAttribute('sandbox'),
        accessible: false
      };

      let inner = null;
      try {
        inner = frame.contentDocument;
      } catch (err) {
        meta.blockedBy = err.message;
      }

      if (inner) {
        meta.accessible = true;
        report.push(meta);
        describe(inner, childPath);
      } else {
        meta.blockedBy = meta.blockedBy || 'contentDocument is null (cross-origin or not loaded)';
        report.push(meta);
      }
    });
  };

  describe(document, 'top');
  console.log('=== FRAME TREE ===');
  console.log(JSON.stringify(report, null, 2));

  // ---------------------------------------------------------------------
  // Replay what tick() decides, one filter at a time. If translation stops
  // after a few page turns, exactly one of these counts collapses to zero and
  // that pinpoints which assumption is wrong.
  // ---------------------------------------------------------------------
  const SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, dd, figcaption, td';

  const frameOffset = (doc) => {
    let x = 0, y = 0, win = doc.defaultView;
    while (win && win !== window) {
      let fe;
      try { fe = win.frameElement; } catch { break; }
      if (!fe) break;
      const r = fe.getBoundingClientRect();
      x += r.left; y += r.top;
      win = fe.ownerDocument.defaultView;
    }
    return { x, y };
  };

  const analysis = [];
  const walk = (doc, path) => {
    doc.querySelectorAll('iframe, frame').forEach((frame, i) => {
      let inner = null;
      try { inner = frame.contentDocument; } catch { return; }
      if (!inner || !inner.body) return;

      const childPath = `${path} > iframe[${i}]`;
      const box = frame.getBoundingClientRect();
      if (onScreen(inner) !== 'yes') return;

      const offset = frameOffset(inner);
      const padX = window.innerWidth * 1.2;
      const padY = window.innerHeight * 1.2;

      const counts = { untouched: 0, hasLetters: 0, notChinese: 0, inViewport: 0 };
      const rejected = [];

      for (const el of inner.querySelectorAll(SELECTOR)) {
        if (el.hasAttribute('data-kbr-state')) continue;
        if (el.querySelector(SELECTOR)) continue;
        counts.untouched++;

        const text = el.textContent.trim();
        if (text.length < 2 || !/\p{L}/u.test(text)) continue;
        counts.hasLetters++;

        const han = (text.match(/\p{Script=Han}/gu) || []).length;
        if (han / text.length > 0.3) continue;
        counts.notChinese++;

        const r = el.getBoundingClientRect();
        const left = r.left + offset.x;
        const top = r.top + offset.y;
        const inX = !(left + r.width < -padX || left > window.innerWidth + padX);
        const inY = !(top + r.height < -padY || top > window.innerHeight + padY);

        if (inX && inY) counts.inViewport++;
        else if (rejected.length < 4) {
          rejected.push({
            text: text.slice(0, 40),
            elemRect: { left: Math.round(r.left), top: Math.round(r.top) },
            afterOffset: { left: Math.round(left), top: Math.round(top) },
            failedOn: !inX ? 'horizontal' : 'vertical'
          });
        }
      }

      analysis.push({
        frame: childPath,
        frameBox: {
          left: Math.round(box.left), top: Math.round(box.top),
          width: Math.round(box.width), height: Math.round(box.height)
        },
        innerViewport: { w: inner.defaultView.innerWidth, h: inner.defaultView.innerHeight },
        innerScroll: { x: Math.round(inner.defaultView.scrollX), y: Math.round(inner.defaultView.scrollY) },
        bodyTransform: inner.defaultView.getComputedStyle(inner.body).transform,
        offsetApplied: { x: Math.round(offset.x), y: Math.round(offset.y) },
        topViewport: { w: window.innerWidth, h: window.innerHeight },
        counts,
        rejectedSamples: rejected
      });

      walk(inner, childPath);
    });
  };
  walk(document, 'top');

  console.log('=== TICK REPLAY (visible frames only) ===');
  console.log(JSON.stringify(analysis, null, 2));

  return { report, analysis };
})();
