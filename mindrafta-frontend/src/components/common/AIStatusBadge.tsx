import React, { useState } from 'react';
import { useAIStatus, AITier } from '../../context/AIStatusContext';

const tierStyle: Record<AITier, { color: string; label: string; emoji: string; tooltip: string }> = {
  cloud: {
    color: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-200',
    label: 'Cloud AI',
    emoji: '🟢',
    tooltip: 'Connected to a cloud AI provider (Gemini or OpenAI). Best quality.',
  },
  local: {
    color: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-200',
    label: 'Local AI',
    emoji: '🟡',
    tooltip: 'Running a small AI model locally. Slower; quality is good for summarisation.',
  },
  heuristic: {
    color: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-900/40 dark:text-rose-200',
    label: 'Heuristic',
    emoji: '🔴',
    tooltip: 'No AI model available — using extractive heuristics. Output is honest but limited.',
  },
  unknown: {
    color: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300',
    label: 'AI: …',
    emoji: '⚪',
    tooltip: 'Checking AI status…',
  },
};

const AIStatusBadge: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { status, loading } = useAIStatus();
  const [open, setOpen] = useState(false);
  const tier: AITier = (status?.tier as AITier) || 'unknown';
  const s = tierStyle[tier];

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-medium ${s.color}`}
        title={s.tooltip}
        aria-label={`AI status: ${s.label}`}
      >
        <span aria-hidden="true">{s.emoji}</span>
        {!compact && <span>{loading ? 'Checking…' : s.label}</span>}
      </button>
      {open && status && (
        <div className="absolute right-0 mt-2 w-72 z-50 p-3 rounded-xl border bg-white dark:bg-slate-800 dark:border-slate-700 shadow-lg text-xs">
          <div className="font-semibold mb-1 text-slate-800 dark:text-slate-100">{s.label}</div>
          <div className="text-slate-600 dark:text-slate-300 mb-2">{s.tooltip}</div>
          <ul className="space-y-1 text-slate-600 dark:text-slate-300">
            <li>Cloud: {status.cloud.ok ? 'ok' : (status.cloud.error || 'unavailable')}</li>
            <li>Local: {status.local.ok ? 'ok' : (status.local.error || 'unavailable')}</li>
            <li>Heuristic: always available</li>
          </ul>
          <div className="text-slate-400 mt-2">Last checked: {new Date(status.checkedAt).toLocaleTimeString()}</div>
        </div>
      )}
    </div>
  );
};

export default AIStatusBadge;
