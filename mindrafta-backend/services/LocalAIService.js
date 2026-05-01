/**
 * LocalAIService
 *
 * Runs small Hugging Face models locally via `@xenova/transformers` (ONNX
 * Runtime, pure Node — no Python). Used as a fallback when no cloud AI key
 * is available, so the app stays usable offline after the first model fetch.
 *
 * Models (downloaded lazily on first use, cached under .cache/transformers/):
 *   - Xenova/distilbart-cnn-6-6        (summarisation, ~166MB)
 *   - Xenova/flan-t5-small             (text2text for explain/QA, ~75MB)
 *   - Xenova/whisper-tiny.en           (audio transcription, ~75MB)
 *
 * The library is loaded with a dynamic `import()` inside an async wrapper so
 * a missing install or environment problem does not crash the rest of the
 * app — the dispatcher skips this tier and falls through to Heuristic.
 */

const path = require('path');
const fs = require('fs');

class LocalAIUnavailableError extends Error {
  constructor(message) { super(message); this.name = 'LocalAIUnavailableError'; }
}

const CACHE_DIR = path.join(__dirname, '..', '.cache', 'transformers');

let transformersLib = null;
let initPromise = null;
let summarizer = null;
let textGen = null;
let transcriber = null;
let lastError = null;

async function _initTransformers() {
  if (transformersLib) return transformersLib;
  if (process.env.MINDRAFTA_DISABLE_LOCAL_AI === '1') {
    throw new LocalAIUnavailableError('Local AI disabled by MINDRAFTA_DISABLE_LOCAL_AI=1');
  }
  try {
    // Dynamic import so missing module doesn't crash require() chain
    const lib = await import('@xenova/transformers');
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
    lib.env.cacheDir = CACHE_DIR;
    lib.env.allowLocalModels = true;
    transformersLib = lib;
    return lib;
  } catch (err) {
    lastError = err;
    throw new LocalAIUnavailableError(
      `Could not load @xenova/transformers: ${err.message}. ` +
      `Run \`npm install\` in mindrafta-backend/ to enable the local AI tier.`
    );
  }
}

async function _ensureSummarizer() {
  if (summarizer) return summarizer;
  const lib = await _initTransformers();
  try {
    summarizer = await lib.pipeline('summarization', 'Xenova/distilbart-cnn-6-6', {
      quantized: true
    });
    return summarizer;
  } catch (err) {
    lastError = err;
    throw new LocalAIUnavailableError(`Summariser load failed: ${err.message}`);
  }
}

async function _ensureTextGen() {
  if (textGen) return textGen;
  const lib = await _initTransformers();
  try {
    textGen = await lib.pipeline('text2text-generation', 'Xenova/flan-t5-small', {
      quantized: true
    });
    return textGen;
  } catch (err) {
    lastError = err;
    throw new LocalAIUnavailableError(`Text generator load failed: ${err.message}`);
  }
}

async function _ensureTranscriber() {
  if (transcriber) return transcriber;
  const lib = await _initTransformers();
  try {
    transcriber = await lib.pipeline(
      'automatic-speech-recognition',
      'Xenova/whisper-tiny.en',
      { quantized: true }
    );
    return transcriber;
  } catch (err) {
    lastError = err;
    throw new LocalAIUnavailableError(`Whisper load failed: ${err.message}`);
  }
}

/**
 * Probe the local tier without committing to a full model download. Returns
 * true if the transformers library can be imported. Actual pipelines are
 * still lazy-loaded on first real call.
 */
async function probe() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      await _initTransformers();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  })();
  return initPromise;
}

class LocalAIService {

  static async isReady() {
    const r = await probe();
    return {
      ready: r.ok,
      error: r.ok ? null : r.error,
      modelsCached: fs.existsSync(CACHE_DIR)
        ? fs.readdirSync(CACHE_DIR).filter(n => !n.startsWith('.'))
        : []
    };
  }

  static async summarize(text, maxLength = 160) {
    const pipe = await _ensureSummarizer();
    const out = await pipe(text.slice(0, 4000), {
      max_length: maxLength, min_length: Math.min(40, Math.floor(maxLength / 3))
    });
    const summaryText = Array.isArray(out) ? out[0]?.summary_text : out.summary_text;
    return summaryText || '';
  }

  static async explain(concept, level = 'intermediate') {
    const pipe = await _ensureTextGen();
    const promptByLevel = {
      eli5: `Explain this to a 10-year-old in simple words: ${concept}`,
      intermediate: `Summarise this for a college student in 3 sentences: ${concept}`,
      expert: `Write a precise technical explanation of this for a graduate student: ${concept}`
    };
    const prompt = promptByLevel[level] || promptByLevel.intermediate;
    const out = await pipe(prompt, { max_new_tokens: 220 });
    const text = Array.isArray(out) ? out[0]?.generated_text : out.generated_text;
    return text || '';
  }

  static async transcribe(audioPath) {
    const pipe = await _ensureTranscriber();
    const out = await pipe(audioPath, { chunk_length_s: 30, stride_length_s: 5 });
    return {
      success: true,
      text: out.text || '',
      language: 'en',
      duration: 0,
      words: [],
      segments: [],
      tier: 'local'
    };
  }

  static async generateNotes(text, userContext = {}) {
    const summary = await this.summarize(text, 180);
    const HeuristicAIService = require('./HeuristicAIService');
    // Use heuristic for structure (definitions, components, etc) but use the
    // local model's summary as the better-quality top-line abstract.
    const draft = HeuristicAIService.generateDualNotes(text, userContext);
    draft.analytical.summary = summary || draft.analytical.summary;
    draft.meta.tier = 'local';
    return draft;
  }

  static lastError() { return lastError; }
}

module.exports = LocalAIService;
module.exports.LocalAIUnavailableError = LocalAIUnavailableError;
