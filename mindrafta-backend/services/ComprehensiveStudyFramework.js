/**
 * ComprehensiveStudyFramework - The "Topic Mastery Matrix" for Mindrafta
 * 
 * Covers EVERY aspect of any academic topic through a 3-tier system:
 * 1. BASICS (Core - Must Know)
 * 2. OPTIONAL (Enhanced Understanding)
 * 3. RARE (Deep Expertise)
 */

const STUDY_FRAMEWORK = {
    // TIER 1: BASICS - Essential for any topic (Must answer in exams)
    basics: [
        { key: 'introduction', label: 'Introduction', description: 'meaning, definition, background, importance' },
        { key: 'classification', label: 'Classification/Types', description: 'categories, kinds, or divisions' },
        { key: 'principle', label: 'Principle/Theory', description: 'basic concept, working, or underlying idea' },
        { key: 'components', label: 'Components/Structure', description: 'parts, elements, or architecture' },
        { key: 'working', label: 'Working/Process', description: 'how it functions step-by-step' },
        { key: 'applications', label: 'Applications/Uses', description: 'real-world usage and examples' },
        { key: 'advantages', label: 'Advantages', description: 'benefits and strengths' },
        { key: 'disadvantages', label: 'Disadvantages/Limitations', description: 'drawbacks or constraints' },
        { key: 'examples', label: 'Examples/Case Studies', description: 'practical illustrations' },
        { key: 'conclusion', label: 'Conclusion', description: 'summary, future scope, or final remarks' }
    ],

    // TIER 2: OPTIONAL - Enhanced understanding (Scoring points in exams)
    optional: [
        { key: 'history', label: 'History/Evolution', description: 'origin, timeline, versions' },
        { key: 'comparison', label: 'Comparison', description: 'vs other methods/technologies' },
        { key: 'mathematical', label: 'Mathematical Model/Formulae', description: 'equations, derivations' },
        { key: 'algorithms', label: 'Algorithms/Flowcharts', description: 'steps in structured form' },
        { key: 'diagram', label: 'Diagram/Neat Sketch', description: 'labeled figure (very scoring!)' },
        { key: 'metrics', label: 'Performance Metrics', description: 'accuracy, efficiency, speed, cost' },
        { key: 'assumptions', label: 'Assumptions', description: 'conditions under which it works' },
        { key: 'challenges', label: 'Challenges/Issues', description: 'real-world problems' },
        { key: 'security', label: 'Security/Ethical Aspects', description: 'privacy, bias, safety' },
        { key: 'future', label: 'Future Scope/Trends', description: 'upcoming improvements' },
        { key: 'caseStudy', label: 'Case Study/Experiment', description: 'practical implementation' },
        { key: 'standards', label: 'Standards/Protocols', description: 'rules, formats, compliance' },
        { key: 'dailyLife', label: 'Applications in Daily Life', description: 'easy examples for exams' }
    ],

    // TIER 3: RARE - Deep expertise (Distinction-level knowledge)
    rare: [
        { key: 'terminology', label: 'Terminology/Key Definitions', description: 'important terms in 1–2 lines' },
        { key: 'constraints', label: 'Assumptions & Constraints', description: 'boundaries of the topic' },
        { key: 'inputOutput', label: 'Input–Output Relationship', description: 'what goes in, what comes out' },
        { key: 'blockDiagram', label: 'Block Diagram Explanation', description: 'system-level view' },
        { key: 'pseudoCode', label: 'Pseudo Code', description: 'for CS/AIML/algorithms' },
        { key: 'complexity', label: 'Complexity Analysis', description: 'time & space (Big-O)' },
        { key: 'experimental', label: 'Experimental Setup', description: 'tools, environment, dataset' },
        { key: 'results', label: 'Results & Observations', description: 'tables, graphs, outputs' },
        { key: 'inference', label: 'Inference/Interpretation', description: 'what results indicate' },
        { key: 'optimization', label: 'Optimization Techniques', description: 'how performance is improved' },
        { key: 'failureCases', label: 'Failure Cases', description: 'when/why it doesn\'t work' },
        { key: 'realWorld', label: 'Real-world Constraints', description: 'cost, scalability, power, latency' },
        { key: 'legal', label: 'Regulatory/Legal Aspects', description: 'laws, guidelines (AI, data)' },
        { key: 'interdisciplinary', label: 'Interdisciplinary Links', description: 'connections to other subjects' },
        { key: 'faqs', label: 'FAQs/Common Misconceptions', description: 'clears examiner traps' }
    ]
};

class ComprehensiveStudyFramework {

    /**
     * Generate a comprehensive prompt for AI processing
     * @param {string} content - The study material
     * @param {string} mode - 'full' | 'basics' | 'exam' | 'deep'
     * @param {object} userContext - Student context
     * @returns {string} - Formatted prompt
     */
    static generatePrompt(content, mode = 'full', userContext = {}) {
        const { course = 'General', learningStyle = 'Visual' } = userContext;

        let sections = [];

        switch (mode) {
            case 'basics':
                sections = STUDY_FRAMEWORK.basics;
                break;
            case 'exam':
                sections = [...STUDY_FRAMEWORK.basics, ...STUDY_FRAMEWORK.optional.slice(0, 5)];
                break;
            case 'deep':
                sections = [...STUDY_FRAMEWORK.basics, ...STUDY_FRAMEWORK.optional, ...STUDY_FRAMEWORK.rare];
                break;
            case 'full':
            default:
                sections = [...STUDY_FRAMEWORK.basics, ...STUDY_FRAMEWORK.optional];
                break;
        }

        const sectionsList = sections.map(s => `- **${s.label}**: ${s.description}`).join('\n');

        return `
ROLE: Expert Academic Tutor & Study Material Creator
STUDENT CONTEXT: ${course} student with ${learningStyle} learning preference

TASK: Analyze the following content and create comprehensive study notes covering these aspects:

${sectionsList}

INSTRUCTIONS:
1. For each applicable section, provide clear, exam-ready content
2. Use bullet points for easy scanning
3. Include mnemonics or memory tricks where possible
4. Highlight key terms that might appear in exams
5. If a section doesn't apply to this content, skip it

CONTENT TO ANALYZE:
"""
${content}
"""

OUTPUT FORMAT: Structured markdown with clear section headers
`;
    }

    /**
     * Generate flashcard prompts covering all tiers
     */
    static generateFlashcardPrompt(content, count = 10, userContext = {}) {
        const { course = 'General' } = userContext;

        return `
ROLE: Flashcard Generator for ${course} student

TASK: Create ${count} flashcards from this content, covering:

BASICS (60% of cards):
- Definition questions
- "What is..." questions  
- Component/part identification
- Advantage/disadvantage questions
- Application examples

OPTIONAL (30% of cards):
- Comparison questions ("X vs Y")
- History/evolution questions
- Process/algorithm steps
- Performance metrics

RARE (10% of cards):
- Edge cases / failure scenarios
- Complexity analysis
- Real-world constraints
- Common misconceptions

CONTENT:
"""
${content}
"""

OUTPUT FORMAT: JSON array with objects containing:
{ "front": "question", "back": "answer", "difficulty": "easy|medium|hard", "category": "basics|optional|rare" }
`;
    }

    /**
     * Generate quiz prompts with comprehensive coverage
     */
    static generateQuizPrompt(content, questionCount = 10, userContext = {}) {
        const { course = 'General' } = userContext;

        return `
ROLE: Exam Question Creator for ${course}

TASK: Generate ${questionCount} multiple-choice questions covering:

DISTRIBUTION:
- 50% Basic concepts (definition, components, working)
- 30% Applied knowledge (applications, advantages, examples)
- 20% Advanced (comparison, edge cases, real-world constraints)

QUESTION TYPES TO INCLUDE:
1. "What is..." (definition)
2. "Which of the following..." (identification)
3. "The main advantage of..." (evaluation)
4. "In comparison to X, Y..." (comparison)
5. "What happens when..." (application)

CONTENT:
"""
${content}
"""

OUTPUT FORMAT: JSON with questions array, each containing:
{ 
  "question": "...", 
  "options": ["A", "B", "C", "D"], 
  "correctAnswer": 0-3, 
  "explanation": "why this is correct",
  "tier": "basics|optional|rare"
}
`;
    }

    /**
     * Generate concept map prompt with hierarchical coverage
     */
    static generateConceptMapPrompt(content, userContext = {}) {
        return `
ROLE: Knowledge Graph Creator

TASK: Create a hierarchical concept map from this content with:

ROOT: Main topic/concept

LEVEL 1 (Basics):
- Definition node
- Components nodes
- Working/Process nodes
- Applications nodes

LEVEL 2 (Optional):
- Comparison branches
- History timeline
- Advantages vs Disadvantages

LEVEL 3 (Deep):
- Edge cases
- Real-world constraints
- Interdisciplinary connections

CONTENT:
"""
${content}
"""

OUTPUT FORMAT: JSON tree structure with:
{ 
  "id": "unique_id",
  "label": "Node Label", 
  "tier": "basics|optional|rare",
  "children": [...] 
}
`;
    }

    /**
     * Get framework sections for UI display
     */
    static getFramework() {
        return STUDY_FRAMEWORK;
    }

    /**
     * Get section by key
     */
    static getSection(tier, key) {
        return STUDY_FRAMEWORK[tier]?.find(s => s.key === key);
    }

    /**
     * Get all sections as flat array
     */
    static getAllSections() {
        return [
            ...STUDY_FRAMEWORK.basics.map(s => ({ ...s, tier: 'basics' })),
            ...STUDY_FRAMEWORK.optional.map(s => ({ ...s, tier: 'optional' })),
            ...STUDY_FRAMEWORK.rare.map(s => ({ ...s, tier: 'rare' }))
        ];
    }
}

module.exports = { ComprehensiveStudyFramework, STUDY_FRAMEWORK };
