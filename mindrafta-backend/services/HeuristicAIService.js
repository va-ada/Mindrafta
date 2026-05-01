/**
 * HeuristicAIService
 *
 * Pure-JavaScript fallback for every AI capability the app uses. No external
 * dependencies, no network, no model files. Deterministic given the same input
 * (no Math.random) so tests can assert exact output.
 *
 * Capabilities:
 *   - summarize(text, n)            → array of bullet sentences (extractive)
 *   - generateFlashcards(text, n)   → flashcards [{front, back, ...}]
 *   - generateQuiz(text, n)         → quiz {questions[], ...}
 *   - generateConceptMap(text)      → graph compatible with InteractiveConceptMap
 *   - generateDualNotes(text, ctx)  → analytical + pedagogical structure
 *   - explain(concept, levels)      → { eli5, intermediate, expert }
 *
 * The output never tries to look like an LLM. It is honest extractive text
 * built from the input. The frontend AIStatusBadge tells the user when the
 * heuristic tier is active, so quality expectations are set correctly.
 */

const { v4: uuidv4 } = require('uuid');

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'and', 'or',
  'but', 'nor', 'so', 'yet', 'for', 'of', 'in', 'on', 'at', 'to', 'from',
  'by', 'with', 'about', 'into', 'through', 'during', 'before', 'after',
  'above', 'below', 'up', 'down', 'out', 'off', 'over', 'under', 'again',
  'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how',
  'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some',
  'such', 'no', 'not', 'only', 'own', 'same', 'than', 'too', 'very', 's',
  't', 'just', 'don', 'now', 'this', 'that', 'these', 'those', 'i', 'me',
  'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours',
  'he', 'him', 'his', 'she', 'her', 'hers', 'it', 'its', 'they', 'them',
  'their', 'theirs', 'what', 'which', 'who', 'whom', 'whose', 'as', 'if',
  'because', 'while', 'although'
]);

/** Lowercase alphabetic tokens, stop-word filtered. */
function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOPWORDS.has(w));
}

/** Simple sentence splitter that keeps reasonable boundaries. */
function splitSentences(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map(s => s.trim())
    .filter(s => s.length >= 12);
}

/** Term-frequency map. */
function termFrequencies(tokens) {
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
  return tf;
}

/** Score each sentence by sum of TF of its content words, weighted by position decay. */
function rankSentences(sentences) {
  const allTokens = sentences.flatMap(tokenize);
  const tf = termFrequencies(allTokens);
  return sentences.map((s, i) => {
    const tokens = tokenize(s);
    const score = tokens.reduce((acc, t) => acc + (tf.get(t) || 0), 0) /
      Math.max(1, tokens.length);
    const positionWeight = 1 - (i / Math.max(sentences.length, 1)) * 0.4;
    return { sentence: s, index: i, score: score * positionWeight, tokens };
  }).sort((a, b) => b.score - a.score);
}

/** Extract candidate noun phrases (capitalized runs + repeated content words). */
function extractKeyPhrases(text, maxPhrases = 12) {
  const phrases = new Set();
  const capRegex = /\b(?:[A-Z][a-zA-Z0-9]+(?:\s+[A-Z][a-zA-Z0-9]+){0,3})\b/g;
  let match;
  while ((match = capRegex.exec(text)) !== null) {
    const p = match[0].trim();
    if (p.length > 3 && !STOPWORDS.has(p.toLowerCase())) phrases.add(p);
  }
  // Also pull frequent content words
  const tf = termFrequencies(tokenize(text));
  const top = [...tf.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
  for (const [w] of top) {
    const properCase = w.charAt(0).toUpperCase() + w.slice(1);
    phrases.add(properCase);
    if (phrases.size >= maxPhrases) break;
  }
  return [...phrases].slice(0, maxPhrases);
}

class HeuristicAIService {

  static summarize(text, count = 5) {
    const sentences = splitSentences(text);
    if (sentences.length === 0) return [];
    const ranked = rankSentences(sentences).slice(0, count);
    // Restore original order
    return ranked.sort((a, b) => a.index - b.index).map(r => r.sentence);
  }

  static generateDualNotes(text, userContext = {}) {
    const { course = 'General', learningStyle = 'Balanced' } = userContext;
    const summary = this.summarize(text, 3);
    const sentences = splitSentences(text);
    const keyPhrases = extractKeyPhrases(text, 8);

    const definitions = [];
    for (const phrase of keyPhrases.slice(0, 5)) {
      const defining = sentences.find(s =>
        s.toLowerCase().includes(phrase.toLowerCase()) &&
        /(is|are|refers to|means|defined as)/i.test(s)
      ) || sentences.find(s => s.toLowerCase().includes(phrase.toLowerCase())) || null;
      if (defining) {
        definitions.push({ term: phrase, definition: defining });
      }
    }

    const analytical = {
      summary: summary.join(' ') || 'No clear summary could be extracted from the provided content.',
      key_definitions: definitions,
      components: keyPhrases.slice(0, 6),
      working_process: this.summarize(text, 5),
      applications: [],
      advantages: [],
      disadvantages: [],
      important_dates: (text.match(/\b(1[5-9]\d{2}|20\d{2})\b/g) || []).slice(0, 5),
      formulas: [],
      comparison: '',
      structure_outline: keyPhrases.slice(0, 6).map((p, i) => `${i + 1}. ${p}`)
    };

    const pedagogical = [
      `## The Big Picture`,
      summary[0] || 'This content covers a study topic worth understanding step by step.',
      ``,
      `## Think of it like this`,
      `For a ${course} student, the key idea is: ${(summary[1] || summary[0] || 'understanding the underlying ideas takes priority over memorising surface details.')}`,
      ``,
      `## Key concepts explained simply`,
      ...definitions.slice(0, 4).map(d => `- **${d.term}** — ${d.definition}`),
      ``,
      `## Daily Byte`,
      summary[2] || 'Re-reading isn\'t learning — testing yourself is.',
      ``,
      `## Why this matters`,
      `These concepts recur in ${course} examinations and applied work. Get them right early.`,
      ``,
      `## Exam tips`,
      `- Be able to define each key term in one sentence`,
      `- Practice with at least 5 worked examples`,
      `- Connect each idea to the one that comes before it`,
      ``,
      `_Generated by the local heuristic engine. AI-generated — review before saving._`
    ].join('\n');

    return {
      success: true,
      meta: {
        timestamp: new Date().toISOString(),
        mode: 'dual_stream',
        tier: 'heuristic'
      },
      analytical,
      pedagogical,
      combined_view: {
        quick_summary: summary.join(' ').slice(0, 280)
      }
    };
  }

  static generateFlashcards(text, count = 10, userContext = {}) {
    const sentences = splitSentences(text);
    const keyPhrases = extractKeyPhrases(text, count + 4);
    const cards = [];

    // Pattern 1: definitional sentences
    const definitionPatterns = [
      /(.+?)\s+(?:is|are)\s+(?:a|an|the)?\s*(.+)/i,
      /(.+?)\s+refers to\s+(.+)/i,
      /(.+?)\s+means\s+(.+)/i,
      /(.+?)\s+is defined as\s+(.+)/i,
    ];

    for (const sentence of sentences) {
      if (cards.length >= count) break;
      for (const pattern of definitionPatterns) {
        const m = sentence.match(pattern);
        if (m && m[1].length < 100 && m[2].length > 5) {
          cards.push({
            id: uuidv4(),
            front: `Define: ${m[1].trim()}`,
            back: m[2].trim(),
            difficulty: 'easy',
            subject: userContext.subject || 'General',
            category: 'basics',
            topic: m[1].trim().split(/\s+/)[0],
            reviewCount: 0,
            correctCount: 0,
            interval: 0,
            repetitions: 0,
            easeFactor: 2.5,
            nextReviewDate: new Date().toISOString()
          });
          break;
        }
      }
    }

    // Pattern 2: key phrases without a found definition
    for (const phrase of keyPhrases) {
      if (cards.length >= count) break;
      if (cards.some(c => c.front.includes(phrase))) continue;
      const ctxSentence = sentences.find(s => s.toLowerCase().includes(phrase.toLowerCase()));
      if (!ctxSentence) continue;
      cards.push({
        id: uuidv4(),
        front: `What do you know about: ${phrase}?`,
        back: ctxSentence,
        difficulty: 'medium',
        subject: userContext.subject || 'General',
        category: 'optional',
        topic: phrase,
        reviewCount: 0,
        correctCount: 0,
        interval: 0,
        repetitions: 0,
        easeFactor: 2.5,
        nextReviewDate: new Date().toISOString()
      });
    }

    // Pattern 3: cloze deletions on remaining top sentences
    const used = new Set(cards.map(c => c.back));
    const ranked = rankSentences(sentences);
    for (const r of ranked) {
      if (cards.length >= count) break;
      if (used.has(r.sentence)) continue;
      const tokens = r.sentence.split(/\s+/);
      if (tokens.length < 6) continue;
      const targetIdx = tokens.findIndex(t =>
        t.length > 5 && /^[A-Za-z]+$/.test(t) && !STOPWORDS.has(t.toLowerCase())
      );
      if (targetIdx === -1) continue;
      const target = tokens[targetIdx].replace(/[.,;!?]$/, '');
      const blanked = [...tokens];
      blanked[targetIdx] = '_____';
      cards.push({
        id: uuidv4(),
        front: `Complete: "${blanked.join(' ')}"`,
        back: `Answer: ${target}\n\nFull: ${r.sentence}`,
        difficulty: 'hard',
        subject: userContext.subject || 'General',
        category: 'rare',
        topic: target,
        reviewCount: 0,
        correctCount: 0,
        interval: 0,
        repetitions: 0,
        easeFactor: 2.5,
        nextReviewDate: new Date().toISOString()
      });
    }

    if (cards.length === 0) {
      cards.push({
        id: uuidv4(),
        front: 'What is the main topic of this material?',
        back: text.slice(0, 240) + (text.length > 240 ? '...' : ''),
        difficulty: 'medium',
        subject: userContext.subject || 'General',
        category: 'basics',
        topic: 'Main topic',
        reviewCount: 0,
        correctCount: 0,
        interval: 0,
        repetitions: 0,
        easeFactor: 2.5,
        nextReviewDate: new Date().toISOString()
      });
    }

    return cards.slice(0, count);
  }

  static generateQuiz(text, questionCount = 5, userContext = {}) {
    const sentences = splitSentences(text);
    const ranked = rankSentences(sentences).slice(0, questionCount);
    const allContentWords = [...new Set(
      sentences.flatMap(s => tokenize(s).filter(t => t.length > 4))
    )];

    const questions = ranked.map((r, i) => {
      const tokens = r.sentence.split(/\s+/);
      let targetIdx = tokens.findIndex(t =>
        t.length > 5 && /^[A-Za-z]+$/.test(t) && !STOPWORDS.has(t.toLowerCase())
      );
      if (targetIdx === -1) targetIdx = Math.floor(tokens.length / 2);
      const target = tokens[targetIdx].replace(/[.,;!?]$/, '');
      const blanked = [...tokens];
      blanked[targetIdx] = '_____';

      // Build distractors: take 3 other content words, deterministic selection
      const distractors = allContentWords
        .filter(w => w.toLowerCase() !== target.toLowerCase())
        .slice(i * 3, i * 3 + 3)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1));
      while (distractors.length < 3) distractors.push(`Option ${distractors.length + 1}`);

      const options = [target, ...distractors];
      // Insert in deterministic position based on index
      const correctIndex = i % 4;
      const reordered = [...options];
      [reordered[0], reordered[correctIndex]] = [reordered[correctIndex], reordered[0]];

      const tier = i < Math.ceil(questionCount * 0.5) ? 'basics'
                 : i < Math.ceil(questionCount * 0.8) ? 'optional' : 'rare';

      return {
        id: uuidv4(),
        type: 'multiple-choice',
        tier,
        question: `Fill in the blank: "${blanked.join(' ')}"`,
        options: reordered,
        correctAnswer: correctIndex,
        explanation: `The original passage reads: "${r.sentence}"`,
        difficulty: tier === 'basics' ? 'easy' : tier === 'optional' ? 'medium' : 'hard',
        topic: target
      };
    });

    return {
      id: uuidv4(),
      title: `Quiz: ${userContext.subject || 'Study Material'} Review`,
      questions,
      keyTopics: extractKeyPhrases(text, 5),
      difficulty: userContext.difficulty || 'medium',
      subject: userContext.subject || 'General',
      questionsCount: questions.length,
      generatedBy: 'heuristic',
      tierDistribution: {
        basics: questions.filter(q => q.tier === 'basics').length,
        optional: questions.filter(q => q.tier === 'optional').length,
        rare: questions.filter(q => q.tier === 'rare').length
      }
    };
  }

  static generateConceptMap(text, _userContext = {}) {
    const sentences = splitSentences(text);
    const phrases = extractKeyPhrases(text, 7);
    const mainTopic = phrases[0] || 'Main Concept';

    const children = phrases.slice(1, 6).map((phrase, i) => {
      const ctx = sentences.find(s => s.toLowerCase().includes(phrase.toLowerCase()));
      const types = ['definition', 'example', 'process', 'relationship', 'fact'];
      return {
        id: `node-${i + 1}`,
        label: phrase,
        type: types[i % types.length],
        description: ctx ? ctx.slice(0, 160) : `Related concept: ${phrase}`,
        children: []
      };
    });

    return {
      root: {
        id: 'root',
        label: mainTopic,
        type: 'definition',
        description: sentences[0] ? sentences[0].slice(0, 200) : 'Central concept from your notes',
        children
      },
      meta: { tier: 'heuristic', generatedAt: new Date().toISOString() }
    };
  }

  static explain(concept, levels = ['eli5', 'intermediate', 'expert']) {
    const out = {};
    const trimmed = concept.trim();
    const sentences = splitSentences(concept);
    const summary = this.summarize(concept, 3);

    if (levels.includes('eli5')) {
      out.eli5 = `Imagine ${trimmed.split(/\s+/).slice(0, 3).join(' ')} like something you already know — say a recipe or a game. ` +
        `In simple words: ${summary[0] || trimmed}. ` +
        `It works because each part has a clear job, and putting them together gives the result.`;
    }
    if (levels.includes('intermediate')) {
      out.intermediate = (summary.length > 0
        ? summary.join(' ')
        : trimmed) + (sentences.length > 1 ? ` Key points to remember: ${extractKeyPhrases(concept, 4).join(', ')}.` : '');
    }
    if (levels.includes('expert')) {
      out.expert = (concept.length > 600
        ? concept
        : `${concept}\n\nFormal restatement: ${summary.join(' ') || trimmed}\n\nKey terms: ${extractKeyPhrases(concept, 6).join(', ')}.`);
    }
    out.meta = { tier: 'heuristic', generatedAt: new Date().toISOString() };
    return out;
  }

  static transcribe(_filePath) {
    // Heuristic tier cannot actually decode audio. Return a clear placeholder.
    return {
      success: true,
      text: '[Local transcription unavailable. Add an OpenAI API key or install the local Whisper model to enable audio-to-text.]',
      language: 'en',
      duration: 0,
      words: [],
      segments: [],
      isMock: true,
      tier: 'heuristic'
    };
  }
}

module.exports = HeuristicAIService;
module.exports.tokenize = tokenize;
module.exports.splitSentences = splitSentences;
module.exports.extractKeyPhrases = extractKeyPhrases;
