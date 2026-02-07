const { callGemini, callOpenAI } = require('./aiService');
const { STUDY_FRAMEWORK } = require('./ComprehensiveStudyFramework');

/**
 * SynergisticAICore - The "Dual Brain" of Mindrafta
 * Enhanced with Comprehensive Study Framework (Basics, Optional, Rare)
 */
class SynergisticAICore {
    constructor() {
        this.defaultProvider = 'gemini';
    }

    /**
     * Process content through dual streams: Analytical & Pedagogical
     * Now with comprehensive 3-tier topic coverage
     */
    async processDualPrompts(content, userContext = {}) {
        const { course = 'General', college = 'Unknown', learningStyle = 'Visual' } = userContext;

        // Build section lists from framework
        const basicsSections = STUDY_FRAMEWORK.basics.map(s => `• ${s.label}: ${s.description}`).join('\n');
        const optionalSections = STUDY_FRAMEWORK.optional.slice(0, 6).map(s => `• ${s.label}: ${s.description}`).join('\n');

        // Prompt A: The "Strict Professor" (Analytical) - Comprehensive Coverage
        const analyticalPrompt = `
ROLE: Expert Academic Tutor for ${course} student at ${college}

TASK: Analyze this content and create structured study notes covering:

📚 BASICS (Essential - Must Know):
${basicsSections}

📖 ENHANCED (If Applicable):
${optionalSections}

OUTPUT FORMAT: JSON with these exact keys:
{
  "summary": "2-3 sentence overview",
  "key_definitions": [{"term": "...", "definition": "..."}],
  "components": ["list of main parts/elements"],
  "working_process": ["step 1", "step 2", ...],
  "applications": ["real-world use 1", "use 2"],
  "advantages": ["benefit 1", "benefit 2"],
  "disadvantages": ["limitation 1", "limitation 2"],
  "important_dates": [],
  "formulas": [],
  "comparison": "vs similar concepts",
  "structure_outline": ["1. Topic", "  1.1 Subtopic", ...]
}

CONTENT:
"""
${content}
"""
`;

        // Prompt B: The "Personal Mentor" (Pedagogical) - Engaging Explanation
        const pedagogicalPrompt = `
ROLE: Personal Study Mentor for ${course} student
LEARNING STYLE: ${learningStyle}

TASK: Create an engaging, memorable explanation of this content.

INCLUDE THESE SECTIONS:

## 🎯 The Big Picture
(What is this about in one simple sentence?)

## 🧠 Think of it Like This...
(Analogy based on ${course} - use coding examples for CS, biological for Med, business for MBA)

## 📚 Key Concepts Explained Simply
(Explain each main concept like you're teaching a friend)

## 💡 Daily Byte - Quick Takeaway
(One fun fact or memory trick)

## ⚡ Why This Matters
(Real-world importance and applications)

## 🎯 Exam Tips
(What examiners usually ask about this topic)

## ❓ Common Misconceptions
(Things students often get wrong)

## 🔗 Connect the Dots
(How this links to other topics in ${course})

Be conversational, encouraging, and use emojis appropriately.

CONTENT:
"""
${content}
"""
`;

        console.log(`[SynergisticAICore] Starting Dual Process for ${course} student...`);

        try {
            // 2. Parallel Execution
            const [analyticalResult, pedagogicalResult] = await Promise.all([
                this._callAI(analyticalPrompt, { temperature: 0.2 }),
                this._callAI(pedagogicalPrompt, { temperature: 0.7 })
            ]);

            // 3. Synthesis
            return {
                success: true,
                meta: {
                    timestamp: new Date().toISOString(),
                    mode: 'dual_stream'
                },
                analytical: this._parseJSON(analyticalResult), // Attempt to parse strict JSON
                pedagogical: pedagogicalResult, // Keep as rich text/markdown
                combined_view: this._synthesize(analyticalResult, pedagogicalResult)
            };

        } catch (error) {
            console.error('[SynergisticAICore] Error:', error);
            throw error;
        }
    }

    /**
     * Internal helper to route calls to the configured provider
     * Falls back to intelligent mock responses if API calls fail
     */
    async _callAI(prompt, config) {
        const temperature = config.temperature || 0.7;

        // Try Gemini first
        if (process.env.YOUR_GEMINI_API_KEY) {
            try {
                return await callGemini(prompt, config);
            } catch (error) {
                console.warn('[SynergisticAICore] Gemini call failed:', error.message);
                // Fall through to mock
            }
        }

        // Try OpenAI as backup
        if (process.env.YOUR_OPENAI_API_KEY) {
            try {
                return await callOpenAI(prompt, config);
            } catch (error) {
                console.warn('[SynergisticAICore] OpenAI call failed:', error.message);
                // Fall through to mock
            }
        }

        // Intelligent Mock Fallback for development
        console.log('[SynergisticAICore] Using intelligent mock response (temp:', temperature, ')');
        return this._generateMockResponse(prompt, temperature);
    }

    /**
     * Generate intelligent mock responses based on temperature
     */
    _generateMockResponse(prompt, temperature) {
        if (temperature <= 0.3) {
            // Analytical response (low temp)
            return JSON.stringify({
                summary: "This content covers key concepts in the submitted material. The main themes include foundational principles, practical applications, and theoretical frameworks.",
                key_definitions: [
                    { term: "Core Concept 1", definition: "A fundamental principle extracted from the content" },
                    { term: "Core Concept 2", definition: "An important supporting idea" }
                ],
                important_dates: [],
                formulas: [],
                structure_outline: [
                    "1. Introduction and Overview",
                    "2. Main Concepts and Principles",
                    "3. Applications and Examples",
                    "4. Summary and Key Takeaways"
                ]
            });
        } else {
            // Pedagogical response (high temp)
            return `## 🎓 Your Personal Study Guide

### Think of it like this...
Imagine you're building a LEGO set. Each piece (concept) fits together to create something amazing. Let's break this down!

### 🔑 The Big Picture
The content you're studying is like learning to cook a new recipe. You need to understand the ingredients (key terms), the process (methodology), and the final dish (outcome).

### 💡 Daily Byte
**Quick Insight**: The best way to remember something is to teach it to someone else! Try explaining these concepts to a friend.

### 🎯 Your Action Items
1. Review the key definitions
2. Create flashcards for important terms
3. Practice with sample problems
4. Connect this to what you already know

### 🌟 You've Got This!
Remember, every expert was once a beginner. Keep studying, stay curious, and you'll master this material!`;
        }
    }

    /**
     * Helper to safely parse AI JSON output
     */
    _parseJSON(text) {
        try {
            // Remove any markdown code block markers
            const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(cleanText);
        } catch (e) {
            console.warn('[SynergisticAICore] JSON parse failed, returning raw text', e);
            return { raw_content: text, error: 'Failed to parse structured output' };
        }
    }

    _synthesize(analytical, pedagogical) {
        return {
            quick_summary: "Generated from Dual Streams",
            // In a real app, we might do a 3rd AI pass to merge them, 
            // but for now we return them as distinct actionable chunks.
        };
    }
}

module.exports = new SynergisticAICore();
