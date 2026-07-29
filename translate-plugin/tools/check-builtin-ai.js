/**
 * Probe for Chrome's built-in on-device translation model.
 *
 * If this is available it replaces the Google endpoint entirely: the model runs
 * locally, so there is no quota, no IP block, and no network call per paragraph.
 * Paste into the DevTools console on any page.
 */
(async () => {
  const out = {
    userAgent: navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0] || navigator.userAgent
  };

  // The API moved from `self.translation` to a global `Translator` during
  // origin trial, so check both shapes.
  out.hasTranslatorGlobal = typeof Translator !== 'undefined';
  out.hasLegacyNamespace = typeof self.translation !== 'undefined';
  out.hasLanguageDetector = typeof LanguageDetector !== 'undefined';

  const pairs = [
    { sourceLanguage: 'en', targetLanguage: 'zh-Hant' },
    { sourceLanguage: 'en', targetLanguage: 'zh' },
    { sourceLanguage: 'ja', targetLanguage: 'zh-Hant' }
  ];

  if (out.hasTranslatorGlobal) {
    out.availability = {};
    for (const pair of pairs) {
      const label = `${pair.sourceLanguage}->${pair.targetLanguage}`;
      try {
        out.availability[label] = await Translator.availability(pair);
      } catch (err) {
        out.availability[label] = `error: ${err.message}`;
      }
    }

    // Only attempt a real translation if a model is ready or downloadable.
    const usable = Object.entries(out.availability).find(
      ([, state]) => state === 'available' || state === 'downloadable' || state === 'downloading'
    );
    if (usable) {
      try {
        const [src, tgt] = usable[0].split('->');
        const translator = await Translator.create({ sourceLanguage: src, targetLanguage: tgt });
        out.sampleTranslation = await translator.translate(
          'It was the best of times, it was the worst of times.'
        );
      } catch (err) {
        out.sampleError = `${err.name}: ${err.message}`;
      }
    }
  } else if (out.hasLegacyNamespace) {
    try {
      out.legacyCanTranslate = await self.translation.canTranslate(pairs[0]);
    } catch (err) {
      out.legacyError = err.message;
    }
  }

  console.log(JSON.stringify(out, null, 2));
  return out;
})();
