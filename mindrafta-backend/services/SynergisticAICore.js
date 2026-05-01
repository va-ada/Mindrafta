/**
 * SynergisticAICore — kept as the public dual-stream notes API the rest of
 * the codebase imports. All real work now lives in AIDispatcher, which picks
 * cloud / local / heuristic tier per call.
 */

class SynergisticAICore {
    async processDualPrompts(content, userContext = {}) {
        const AIDispatcher = require('./AIDispatcher');
        return AIDispatcher.generateNotes(content, userContext);
    }
}

module.exports = new SynergisticAICore();
