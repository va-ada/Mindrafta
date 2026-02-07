/**
 * AIQuizGenerator - Generates intelligent quizzes using Gemini AI
 * Uses the Comprehensive Study Framework to create exam-focused questions
 */

const { callGemini } = require('./aiService');
const { v4: uuidv4 } = require('uuid');
const { STUDY_FRAMEWORK } = require('./ComprehensiveStudyFramework');

class AIQuizGenerator {

    /**
     * Generate quiz using AI - First extracts key topics, then creates questions
     */
    static async generateQuiz(content, questionCount = 5, userContext = {}) {
        const { course = 'General', difficulty = 'medium' } = userContext;

        // Build the framework sections for the prompt
        const basicsSections = STUDY_FRAMEWORK.basics.map(s => s.label).join(', ');

        const prompt = `
ROLE: Expert Exam Question Creator for ${course} students

TASK: Analyze this content and generate ${questionCount} multiple-choice quiz questions.

STEP 1 - EXTRACT KEY TOPICS:
First, identify the 3-5 most IMPORTANT topics/concepts from this content.
Focus on: ${basicsSections}

STEP 2 - CREATE QUESTIONS:
For each key topic, create questions that test:
- BASICS (50%): Definitions, components, working process
- OPTIONAL (30%): Applications, advantages/disadvantages, comparisons  
- RARE (20%): Edge cases, misconceptions, real-world constraints

QUESTION GUIDELINES:
- Questions should test understanding, not just memorization
- IMPORTANT: Wrong options (distractors) must be PLAUSIBLE - they should seem correct but have subtle errors
- Distractors should reflect common misconceptions students have
- Each wrong option should be close enough to the truth that students need to think carefully
- Explanations should teach why the answer is correct AND why the distractors are wrong

CONTENT TO ANALYZE:
"""
${content}
"""

OUTPUT FORMAT (JSON only, no markdown):
{
  "keyTopics": ["topic1", "topic2", ...],
  "questions": [
    {
      "question": "Clear, specific question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Why this is the correct answer and why others are wrong",
      "tier": "basics|optional|rare",
      "topic": "which key topic this tests"
    }
  ]
}
`;

        try {
            console.log('[AIQuizGenerator] Calling Gemini for quiz generation...');
            const response = await callGemini(prompt, { temperature: 0.4 });

            // Parse the JSON response
            const parsed = this._parseAIResponse(response);

            if (parsed && parsed.questions && parsed.questions.length > 0) {
                return {
                    id: uuidv4(),
                    title: `Quiz: ${parsed.keyTopics?.[0] || 'Study Material'} Mastery`,
                    questions: parsed.questions.map(q => ({
                        id: uuidv4(),
                        ...q,
                        difficulty: q.tier === 'basics' ? 'easy' : (q.tier === 'optional' ? 'medium' : 'hard')
                    })),
                    keyTopics: parsed.keyTopics || [],
                    difficulty: difficulty,
                    subject: 'AI Generated',
                    questionsCount: parsed.questions.length,
                    generatedBy: 'gemini-ai',
                    tierDistribution: {
                        basics: parsed.questions.filter(q => q.tier === 'basics').length,
                        optional: parsed.questions.filter(q => q.tier === 'optional').length,
                        rare: parsed.questions.filter(q => q.tier === 'rare').length
                    }
                };
            }

            // Fallback to local generation if AI fails
            console.log('[AIQuizGenerator] AI response parsing failed, using fallback');
            return this._fallbackGenerate(content, questionCount, difficulty);

        } catch (error) {
            console.error('[AIQuizGenerator] AI Error:', error.message);
            return this._fallbackGenerate(content, questionCount, difficulty);
        }
    }

    /**
     * Parse AI response, handling various formats
     */
    static _parseAIResponse(text) {
        try {
            // Remove markdown code blocks if present
            let cleanText = text
                .replace(/```json\s*/gi, '')
                .replace(/```\s*/g, '')
                .trim();

            // Find JSON object in response
            const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            return null;
        } catch (e) {
            console.warn('[AIQuizGenerator] JSON parse failed:', e.message);
            return null;
        }
    }

    /**
     * Fallback generator when AI fails
     */
    static _fallbackGenerate(content, questionCount, difficulty) {
        const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 15);
        const questions = [];

        for (let i = 0; i < Math.min(questionCount, sentences.length); i++) {
            const sentence = sentences[i]?.trim();
            if (!sentence) continue;

            questions.push({
                id: uuidv4(),
                question: `What is being described: "${sentence.substring(0, 60)}..."?`,
                options: [
                    'The correct interpretation from the material',
                    'An incorrect interpretation',
                    'A common misconception',
                    'None of the above'
                ],
                correctAnswer: 0,
                explanation: `This tests understanding of the concept: ${sentence}`,
                tier: i < 2 ? 'basics' : (i < 4 ? 'optional' : 'rare'),
                difficulty: i < 2 ? 'easy' : (i < 4 ? 'medium' : 'hard'),
                topic: 'General'
            });
        }

        return {
            id: uuidv4(),
            title: 'Quiz: Study Material Review',
            questions,
            keyTopics: ['General Review'],
            difficulty,
            subject: 'Fallback Generated',
            questionsCount: questions.length,
            generatedBy: 'fallback',
            tierDistribution: {
                basics: questions.filter(q => q.tier === 'basics').length,
                optional: questions.filter(q => q.tier === 'optional').length,
                rare: questions.filter(q => q.tier === 'rare').length
            }
        };
    }

    /**
     * Generate flashcards using AI
     */
    static async generateFlashcards(content, count = 10, userContext = {}) {
        const { course = 'General' } = userContext;

        const prompt = `
ROLE: Flashcard Creator for ${course} student

TASK: Create ${count} flashcards from this content.

STEP 1: Identify the key concepts and terms
STEP 2: Create flashcards covering:
- 60% BASICS: Definitions, key terms, core concepts
- 30% OPTIONAL: Applications, comparisons, processes
- 10% RARE: Edge cases, common mistakes, advanced insights

CONTENT:
"""
${content}
"""

OUTPUT FORMAT (JSON only):
{
  "flashcards": [
    {
      "front": "Question or term",
      "back": "Answer or definition",
      "category": "basics|optional|rare",
      "topic": "related topic"
    }
  ]
}
`;

        try {
            const response = await callGemini(prompt, { temperature: 0.5 });
            const parsed = this._parseAIResponse(response);

            if (parsed && parsed.flashcards) {
                return parsed.flashcards.map(f => ({
                    id: uuidv4(),
                    front: f.front,
                    back: f.back,
                    difficulty: f.category === 'basics' ? 'easy' : (f.category === 'optional' ? 'medium' : 'hard'),
                    subject: 'AI Generated',
                    category: f.category || 'basics',
                    topic: f.topic || 'General',
                    reviewCount: 0,
                    correctCount: 0,
                    nextReviewDate: new Date().toISOString()
                }));
            }
            return null;
        } catch (error) {
            console.error('[AIQuizGenerator] Flashcard generation error:', error.message);
            return null;
        }
    }
}

module.exports = AIQuizGenerator;
