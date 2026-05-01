import React from 'react';
import { Link } from 'react-router-dom';
import AIStatusBadge from '../components/common/AIStatusBadge';

interface ToolCard {
  title: string;
  emoji: string;
  description: string;
  to: string;
  cta: string;
  accent: string;
}

const TOOLS: ToolCard[] = [
  {
    title: 'Visual Concept Mapping',
    emoji: '🗺️',
    description:
      'Turn any note into an interactive concept map. Spot relationships you missed in linear text and use the graph as a revision aid before exams.',
    to: '/concept-maps',
    cta: 'Open concept maps',
    accent: 'from-indigo-500 to-purple-600',
  },
  {
    title: 'Smart Study Planner',
    emoji: '📅',
    description:
      'A daily plan that adapts to your streak, your due flashcards, and your subjects. Mark items done, keep your XP rising, and avoid cramming the night before.',
    to: '/smart-planner',
    cta: 'See today\'s plan',
    accent: 'from-emerald-500 to-teal-600',
  },
  {
    title: 'Explain It Differently',
    emoji: '💡',
    description:
      'Paste any concept and get three explanations side by side: ELI5 for intuition, college-level for clarity, and expert-level for depth. Save the best as a note.',
    to: '/explain',
    cta: 'Try an explanation',
    accent: 'from-amber-500 to-orange-600',
  },
];

const AdvancedTools: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Advanced tools</h1>
          <p className="text-slate-600 dark:text-slate-400">Go beyond notes — visualise, plan, and re-explain.</p>
        </div>
        <AIStatusBadge />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TOOLS.map((t) => (
          <Link
            key={t.title}
            to={t.to}
            className="group bg-white dark:bg-slate-800 rounded-2xl p-6 shadow hover:shadow-xl transition-shadow flex flex-col"
          >
            <div className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${t.accent} flex items-center justify-center text-3xl mb-4`}>
              {t.emoji}
            </div>
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">
              {t.title}
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 flex-1">
              {t.description}
            </p>
            <span className="text-indigo-600 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1 font-medium">
              {t.cta} <span aria-hidden="true">→</span>
            </span>
          </Link>
        ))}
      </div>

      <p className="text-xs text-slate-500 mt-8 italic">
        Tip: every AI feature degrades to a local model or honest extractive heuristics if cloud
        keys are not configured. Click the badge above to see which tier is currently active.
      </p>
    </div>
  );
};

export default AdvancedTools;
