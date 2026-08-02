/**
 * Pagination probe — paste into the DevTools console on the Kobo reader page
 * with the top frame selected.
 *
 * `below` mode makes a chapter longer than it was when Kobo measured it, and
 * Kobo keeps the page count it measured. This reports how many columns each
 * visible chapter really occupies, and gives you a button to fire the same
 * re-measure nudge the extension fires automatically — so you can tell whether
 * this reader build reacts to it at all.
 *
 *   kbrProbe()      report every visible chapter frame
 *   kbrNudge()      ask the reader to re-measure, then report again
 */
(() => {
  const visible = () => {
    const frames = [];
    const walk = (doc) => {
      for (const frame of doc.querySelectorAll('iframe, frame')) {
        let inner = null;
        try {
          inner = frame.contentDocument;
        } catch {
          continue;
        }
        if (!inner || !inner.body) continue;

        const rect = frame.getBoundingClientRect();
        const style = frame.ownerDocument.defaultView.getComputedStyle(frame);
        const onScreen =
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          parseFloat(style.opacity) !== 0 &&
          rect.width >= 2 &&
          rect.height >= 2 &&
          rect.bottom > 0 &&
          rect.right > 0;

        if (onScreen) frames.push({ frame, doc: inner });
        walk(inner);
      }
    };
    walk(document);
    return frames;
  };

  const columns = (doc) => {
    const page = doc.defaultView.innerWidth || 1;
    const track = Math.max(doc.body.scrollWidth, doc.documentElement.scrollWidth);
    return { page, track, columns: Math.ceil(track / page) };
  };

  const kbrProbe = () => {
    const rows = visible().map(({ doc }) => {
      const style = doc.defaultView.getComputedStyle(doc.body);
      const { page, track, columns: count } = columns(doc);
      return {
        pageWidth: page,
        trackWidth: track,
        impliedColumns: count, // compare against the page count the reader shows
        columnWidth: style.columnWidth,
        columnCount: style.columnCount,
        columnGap: style.columnGap,
        bodyTransform: style.transform,
        translations: doc.querySelectorAll('.kbr-translation').length,
        translated: doc.querySelectorAll('[data-kbr-state="done"]').length
      };
    });
    console.table(rows);
    return rows;
  };

  /**
   * Same nudge as content.js: a real width change (which is what a
   * ResizeObserver reacts to — a synthetic event alone would not be) followed
   * by a resize event on both the frame and the top window.
   */
  const kbrNudge = () => {
    const before = kbrProbe();

    for (const { frame, doc } of visible()) {
      const width = frame.getBoundingClientRect().width;
      const inline = frame.style.width;
      frame.style.width = `${width - 1}px`;
      requestAnimationFrame(() => {
        frame.style.width = inline;
        requestAnimationFrame(() => {
          doc.defaultView.dispatchEvent(new Event('resize'));
          window.dispatchEvent(new Event('resize'));
        });
      });
    }

    setTimeout(() => {
      console.log('=== AFTER NUDGE === (check whether the reader’s page count moved)');
      kbrProbe();
    }, 1200);

    return before;
  };

  Object.assign(window, { kbrProbe, kbrNudge });
  console.log('kbrProbe() / kbrNudge() ready');
  return kbrProbe();
})();
