/**
 * Pre-warm the local AI model cache.
 *
 * Without this, the first request that hits the local AI tier downloads
 * roughly 316 MB of ONNX model files in the foreground. Running this script
 * once during deployment prep means the first user-facing request is fast,
 * and the app stays usable on subsequent launches even when offline.
 */

(async () => {
  try {
    const LocalAIService = require('../services/LocalAIService');
    console.log('Probing local AI…');
    const r = await LocalAIService.isReady();
    if (!r.ready) {
      console.error('Local AI is not ready:', r.error);
      console.error('Try `npm install` and re-run this script.');
      process.exit(1);
    }

    console.log('Downloading distilbart-cnn-6-6 (summarisation)…');
    await LocalAIService.summarize('Quicksort is a sorting algorithm that uses divide and conquer.', 60);
    console.log('  ok');

    console.log('Downloading flan-t5-small (explanation)…');
    await LocalAIService.explain('the photoelectric effect', 'intermediate');
    console.log('  ok');

    // Whisper model is only loaded if the user actually transcribes audio;
    // we don't pre-warm it because it requires a real audio file as input.

    console.log('\nLocal AI cache is ready under .cache/transformers/.');
    process.exit(0);
  } catch (err) {
    console.error('Prefetch failed:', err.message);
    process.exit(1);
  }
})();
