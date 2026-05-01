/**
 * AIDispatcher
 *
 * Single entry point for every AI capability the app needs. Picks one of
 * three tiers per call:
 *
 *   1. Cloud      — Gemini → OpenAI (real API keys must be present and valid)
 *   2. Local      — @xenova/transformers running small Hugging Face models
 *   3. Heuristic  — pure-JS extractive fallback (always works, always fast)
 *
 * Every method returns the produced artifact AND a `tier` field so the
 * frontend AIStatusBadge can show the user which engine handled their
 * request. Routes set `X-AI-Tier` response header from this for toasts.
 *
 * Cloud health is probed lazily and cached for 5 minutes — we don't want
 * every single request to do a connectivity check round-trip.
 *
 * If a tier throws mid-call, the dispatcher falls through to the next tier
 * automatically, so a Gemini quota error in production silently degrades
 * to local rather than 500-ing the whole request.
 */

const HeuristicAIService = require('./HeuristicAIService');
const LocalAIService = require('./LocalAIService');
const { callGemini, callOpenAI } = require('./aiService');

const HEALTH_CACHE_MS = 5 * 60 * 1000;

class AIDispatcher {
  constructor() {
    this.cloudHealth = { ok: false, lastCheckedAt: 0, error: null };
    this.localHealth = { ok: false, lastCheckedAt: 0, error: null };
    this.providers = this._detectProviders();
  }

  _detectProviders() {
    const placeholders = new Set([
      '', undefined, null,
      'your_gemini_api_key_here', 'your-gemini-api-key-here',
      'your_openai_api_key_here', 'your-openai-api-key-here'
    ]);
    const gemini = process.env.YOUR_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    const openai = process.env.YOUR_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
    return {
      gemini: !placeholders.has(gemini) && typeof gemini === 'string' && gemini.length > 10,
      openai: !placeholders.has(openai) && typeof openai === 'string' && openai.length > 10
    };
  }

  async _refreshCloudHealth(force = false) {
    if (!force && Date.now() - this.cloudHealth.lastCheckedAt < HEALTH_CACHE_MS) {
      return this.cloudHealth;
    }
    if (!this.providers.gemini && !this.providers.openai) {
      this.cloudHealth = { ok: false, lastCheckedAt: Date.now(), error: 'no_api_key' };
      return this.cloudHealth;
    }
    try {
      // Tiny ping prompt; if either provider answers we mark cloud healthy.
      if (this.providers.gemini) {
        await callGemini('Reply with: ok', { temperature: 0 });
      } else {
        await callOpenAI('Reply with: ok', { temperature: 0 });
      }
      this.cloudHealth = { ok: true, lastCheckedAt: Date.now(), error: null };
    } catch (err) {
      this.cloudHealth = { ok: false, lastCheckedAt: Date.now(), error: err.message };
    }
    return this.cloudHealth;
  }

  async _refreshLocalHealth(force = false) {
    if (!force && Date.now() - this.localHealth.lastCheckedAt < HEALTH_CACHE_MS) {
      return this.localHealth;
    }
    try {
      const r = await LocalAIService.isReady();
      this.localHealth = {
        ok: r.ready,
        lastCheckedAt: Date.now(),
        error: r.error,
        modelsCached: r.modelsCached
      };
    } catch (err) {
      this.localHealth = { ok: false, lastCheckedAt: Date.now(), error: err.message };
    }
    return this.localHealth;
  }

  async getStatus() {
    const [cloud, local] = await Promise.all([
      this._refreshCloudHealth(false),
      this._refreshLocalHealth(false)
    ]);
    let tier = 'heuristic';
    if (cloud.ok) tier = 'cloud';
    else if (local.ok) tier = 'local';
    return {
      tier,
      cloud: { ...cloud, providers: this.providers },
      local,
      heuristic: { ok: true },
      checkedAt: new Date().toISOString()
    };
  }

  async _runCloud(prompt, opts = {}) {
    if (!this.providers.gemini && !this.providers.openai) {
      throw new Error('no_api_key');
    }
    if (this.providers.gemini) {
      try { return await callGemini(prompt, opts); }
      catch (e) { if (!this.providers.openai) throw e; }
    }
    return await callOpenAI(prompt, opts);
  }

  /** Try tier order [cloud, local, heuristic] for a given function-of-tier. */
  async _withFallback(impls) {
    const status = await this.getStatus();
    const order = status.tier === 'cloud' ? ['cloud', 'local', 'heuristic']
                : status.tier === 'local' ? ['local', 'heuristic']
                : ['heuristic'];
    let lastError = null;
    for (const tier of order) {
      if (!impls[tier]) continue;
      try {
        const result = await impls[tier]();
        return { result, tier };
      } catch (err) {
        lastError = err;
        // Any error invalidates that tier for this call; try next.
      }
    }
    throw lastError || new Error('All AI tiers failed');
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Public API — mirrors the capabilities used across the app
  // ─────────────────────────────────────────────────────────────────────

  async generateNotes(content, userContext = {}) {
    const cloudPrompt = this._buildDualPrompt(content, userContext);
    const { result, tier } = await this._withFallback({
      cloud: async () => {
        const [analyticalRaw, pedagogicalRaw] = await Promise.all([
          this._runCloud(cloudPrompt.analytical, { temperature: 0.2 }),
          this._runCloud(cloudPrompt.pedagogical, { temperature: 0.7 })
        ]);
        return {
          success: true,
          meta: { timestamp: new Date().toISOString(), mode: 'dual_stream', tier: 'cloud' },
          analytical: this._safeParseJSON(analyticalRaw),
          pedagogical: pedagogicalRaw,
          combined_view: { quick_summary: 'Cloud-generated dual-stream notes.' }
        };
      },
      local: () => LocalAIService.generateNotes(content, userContext),
      heuristic: () => HeuristicAIService.generateDualNotes(content, userContext)
    });
    result.meta = result.meta || {};
    result.meta.tier = tier;
    return result;
  }

  async generateFlashcards(content, count = 10, userContext = {}) {
    const prompt = `ROLE: Flashcard creator for a ${userContext.course || 'general'} student.
Create exactly ${count} flashcards from the content. Return strict JSON:
{"flashcards":[{"front":"...","back":"...","category":"basics|optional|rare","topic":"..."}]}
CONTENT:\n"""${content}"""`;
    const { result, tier } = await this._withFallback({
      cloud: async () => {
        const raw = await this._runCloud(prompt, { temperature: 0.5 });
        const parsed = this._safeParseJSON(raw);
        if (!parsed?.flashcards) throw new Error('no flashcards in cloud response');
        const { v4: uuidv4 } = require('uuid');
        return parsed.flashcards.slice(0, count).map(f => ({
          id: uuidv4(),
          front: f.front,
          back: f.back,
          difficulty: f.category === 'basics' ? 'easy'
                    : f.category === 'rare' ? 'hard' : 'medium',
          subject: userContext.subject || 'AI Generated',
          category: f.category || 'basics',
          topic: f.topic || 'General',
          reviewCount: 0, correctCount: 0,
          interval: 0, repetitions: 0, easeFactor: 2.5,
          nextReviewDate: new Date().toISOString()
        }));
      },
      heuristic: () => HeuristicAIService.generateFlashcards(content, count, userContext)
    });
    return { cards: result, tier };
  }

  async generateQuiz(content, questionCount = 5, userContext = {}) {
    const prompt = `ROLE: Quiz creator. Generate exactly ${questionCount} multiple-choice questions
from the content. Return strict JSON:
{"keyTopics":["..."], "questions":[{"question":"...","options":["A","B","C","D"],
"correctAnswer":0,"explanation":"...","tier":"basics|optional|rare","topic":"..."}]}
CONTENT:\n"""${content}"""`;
    const { v4: uuidv4 } = require('uuid');
    const { result, tier } = await this._withFallback({
      cloud: async () => {
        const raw = await this._runCloud(prompt, { temperature: 0.4 });
        const parsed = this._safeParseJSON(raw);
        if (!parsed?.questions?.length) throw new Error('no questions in cloud response');
        return {
          id: uuidv4(),
          title: `Quiz: ${parsed.keyTopics?.[0] || 'Study Material'}`,
          questions: parsed.questions.map(q => ({
            id: uuidv4(), type: 'multiple-choice', ...q,
            difficulty: q.tier === 'basics' ? 'easy'
                      : q.tier === 'rare' ? 'hard' : 'medium'
          })),
          keyTopics: parsed.keyTopics || [],
          difficulty: userContext.difficulty || 'medium',
          subject: userContext.subject || 'AI Generated',
          questionsCount: parsed.questions.length,
          generatedBy: 'cloud',
          tierDistribution: {
            basics: parsed.questions.filter(q => q.tier === 'basics').length,
            optional: parsed.questions.filter(q => q.tier === 'optional').length,
            rare: parsed.questions.filter(q => q.tier === 'rare').length
          }
        };
      },
      heuristic: () => HeuristicAIService.generateQuiz(content, questionCount, userContext)
    });
    result.tier = tier;
    return result;
  }

  async generateConceptMap(content, userContext = {}) {
    const prompt = `ROLE: Knowledge mapper. Build a concept map.
Return strict JSON:
{"root":{"id":"root","label":"...","type":"definition","description":"...",
"children":[{"id":"node1","label":"...","type":"definition|example|process|relationship|fact",
"description":"...","children":[]}]}}
CONTENT:\n"""${content}"""`;
    const { result, tier } = await this._withFallback({
      cloud: async () => {
        const raw = await this._runCloud(prompt, { temperature: 0.3 });
        const parsed = this._safeParseJSON(raw);
        if (!parsed?.root) throw new Error('no concept-map root in cloud response');
        return parsed;
      },
      heuristic: () => HeuristicAIService.generateConceptMap(content, userContext)
    });
    result.meta = result.meta || {};
    result.meta.tier = tier;
    return result;
  }

  async transcribe(audioPath, options = {}) {
    const { result, tier } = await this._withFallback({
      cloud: async () => {
        // Cloud Whisper path lives in AudioTranscriptionService; we delegate.
        const ATS = require('./AudioTranscriptionService');
        const r = await ATS._cloudTranscribe(audioPath, options);
        return { ...r, tier: 'cloud' };
      },
      local: () => LocalAIService.transcribe(audioPath),
      heuristic: () => HeuristicAIService.transcribe(audioPath)
    });
    result.tier = tier;
    return result;
  }

  async explain(concept, levels = ['eli5', 'intermediate', 'expert']) {
    const prompt = `Explain "${concept}" at THREE levels and return strict JSON:
{"eli5":"explain like the reader is 10","intermediate":"college student level",
"expert":"graduate-level technical detail"}`;
    const { result, tier } = await this._withFallback({
      cloud: async () => {
        const raw = await this._runCloud(prompt, { temperature: 0.5 });
        const parsed = this._safeParseJSON(raw);
        if (!parsed?.eli5) throw new Error('no eli5 in cloud response');
        return parsed;
      },
      local: async () => {
        const out = {};
        for (const level of levels) {
          out[level] = await LocalAIService.explain(concept, level);
        }
        return out;
      },
      heuristic: () => HeuristicAIService.explain(concept, levels)
    });
    result.meta = { ...(result.meta || {}), tier };
    return result;
  }

  async summarize(text, maxLength = 200) {
    const { result, tier } = await this._withFallback({
      cloud: async () => {
        const raw = await this._runCloud(
          `Summarise the following in 3-5 bullet sentences:\n${text}`,
          { temperature: 0.3 }
        );
        return raw.split(/\n+/).filter(Boolean).slice(0, 5);
      },
      local: async () => {
        const s = await LocalAIService.summarize(text, maxLength);
        return s.split(/(?<=[.!?])\s+/).filter(Boolean);
      },
      heuristic: () => HeuristicAIService.summarize(text, 5)
    });
    return { bullets: result, tier };
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Internals
  // ─────────────────────────────────────────────────────────────────────

  _buildDualPrompt(content, userContext = {}) {
    const { course = 'General', college = 'Unknown', learningStyle = 'Balanced' } = userContext;
    return {
      analytical: `ROLE: Expert academic tutor for a ${course} student at ${college}.
TASK: Produce structured study notes as strict JSON with these keys:
{"summary":"2-3 sentences","key_definitions":[{"term":"...","definition":"..."}],
"components":[],"working_process":[],"applications":[],"advantages":[],"disadvantages":[],
"important_dates":[],"formulas":[],"comparison":"","structure_outline":[]}
CONTENT:\n"""${content}"""`,
      pedagogical: `ROLE: Personal study mentor for a ${course} student.
LEARNING STYLE: ${learningStyle}.
TASK: Write a friendly, structured explanation. Use markdown headings:
## Big Picture, ## Think of it like this, ## Key concepts, ## Daily Byte,
## Why this matters, ## Exam tips, ## Common misconceptions, ## Connect the dots.
CONTENT:\n"""${content}"""`
    };
  }

  _safeParseJSON(text) {
    if (typeof text !== 'string') return null;
    let clean = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    const m = clean.match(/\{[\s\S]*\}/);
    if (m) clean = m[0];
    try { return JSON.parse(clean); } catch { return null; }
  }
}

module.exports = new AIDispatcher();
module.exports.AIDispatcher = AIDispatcher;
