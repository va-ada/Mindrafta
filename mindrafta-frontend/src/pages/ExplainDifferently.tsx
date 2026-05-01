import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/api';
import { Button } from '../components/ui/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AIStatusBadge from '../components/common/AIStatusBadge';

type LevelKey = 'eli5' | 'intermediate' | 'expert';

interface ExplanationData {
  eli5?: string;
  intermediate?: string;
  expert?: string;
  meta?: { tier?: string };
}

const LEVELS: Array<{ key: LevelKey; label: string; emoji: string; tone: string }> = [
  { key: 'eli5', label: 'ELI5', emoji: '🧒', tone: 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300' },
  { key: 'intermediate', label: 'College', emoji: '📚', tone: 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300' },
  { key: 'expert', label: 'Expert', emoji: '🎓', tone: 'bg-purple-50 dark:bg-purple-900/20 border-purple-300' },
];

const ExplainDifferently: React.FC = () => {
  const [concept, setConcept] = useState('');
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState<ExplanationData | null>(null);

  const submit = async () => {
    if (concept.trim().length < 3) {
      toast.error('Type a concept (at least 3 characters)');
      return;
    }
    setLoading(true);
    setExplanation(null);
    try {
      const res = await api.post<{ success: boolean; data: ExplanationData }>('/ai/explain', {
        concept: concept.trim(),
        levels: ['eli5', 'intermediate', 'expert']
      });
      if (res.data?.success) setExplanation(res.data.data);
    } catch (e: any) {
      toast.error(e?.response?.data?.msg || 'Failed to generate explanation');
    } finally {
      setLoading(false);
    }
  };

  const saveAsNote = async () => {
    if (!explanation) return;
    const text = LEVELS.map(l => `## ${l.label}\n${explanation[l.key] || ''}`).join('\n\n');
    const blob = new Blob([`# ${concept}\n\n${text}`], { type: 'text/plain' });
    const file = new File([blob], `${concept.slice(0, 40)}-explanations.txt`, { type: 'text/plain' });
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', `Explanation: ${concept.slice(0, 60)}`);
    fd.append('subject', 'Explanations');
    try {
      await api.post('/content/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Saved to My Notes');
    } catch (e: any) {
      toast.error(e?.response?.data?.msg || 'Failed to save note');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Explain It Differently</h1>
          <p className="text-slate-600 dark:text-slate-400">Same concept, three reading levels, side by side</p>
        </div>
        <AIStatusBadge />
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow mb-6">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Concept or term to explain
        </label>
        <textarea
          value={concept}
          onChange={(e) => setConcept(e.target.value)}
          placeholder="e.g. Quicksort, Photosynthesis, Doppler effect..."
          rows={3}
          className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />
        <div className="flex gap-2 mt-4">
          <Button onClick={submit} disabled={loading} variant="primary">
            {loading ? 'Generating…' : 'Generate explanations'}
          </Button>
          {explanation && (
            <Button onClick={saveAsNote} variant="outline">Save as note</Button>
          )}
        </div>
      </div>

      {loading && <div className="p-12"><LoadingSpinner /></div>}

      {explanation && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {LEVELS.map(({ key, label, emoji, tone }) => (
              <div key={key} className={`rounded-2xl border-l-4 p-5 ${tone}`}>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-2xl">{emoji}</span>
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{label}</h3>
                </div>
                <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {explanation[key] || '—'}
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-4 italic">
            AI-generated — review before saving. Tier: <span className="font-mono">{explanation.meta?.tier || 'unknown'}</span>
          </p>
        </>
      )}
    </div>
  );
};

export default ExplainDifferently;
