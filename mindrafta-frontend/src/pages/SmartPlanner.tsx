import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AIStatusBadge from '../components/common/AIStatusBadge';

interface UpcomingCard { id: string; front: string; subject: string; difficulty: string; }

interface StudyPlanData {
  focus: string;
  suggestions: Array<{ icon?: string; action: string; priority?: string; link?: string }>;
  dailyByte: { title: string; content: string; source?: string } | null;
  streak: number;
  dueFlashcards: number;
  upcoming: UpcomingCard[];
}

const SmartPlanner: React.FC = () => {
  const [plan, setPlan] = useState<StudyPlanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{ success: boolean; data: StudyPlanData }>('/users/study-plan');
        if (!cancelled && res.data?.success) setPlan(res.data.data);
      } catch (e: any) {
        if (!cancelled) setError(e?.response?.data?.msg || 'Failed to load study plan');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="p-12"><LoadingSpinner /></div>;
  if (error) return <div className="p-12 text-red-600">{error}</div>;
  if (!plan) return null;

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Smart Study Planner</h1>
          <p className="text-slate-600 dark:text-slate-400">Today's plan, tailored to your streak and due cards</p>
        </div>
        <AIStatusBadge />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-2xl p-6">
          <div className="text-sm opacity-80 mb-1">Today's focus</div>
          <div className="text-xl font-semibold">{plan.focus}</div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow">
          <div className="text-sm text-slate-500 mb-1">Streak</div>
          <div className="text-3xl font-bold text-orange-500">🔥 {plan.streak} days</div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow">
          <div className="text-sm text-slate-500 mb-1">Cards due today</div>
          <div className="text-3xl font-bold text-indigo-600">{plan.dueFlashcards}</div>
          <Link to="/flashcards" className="text-sm text-indigo-600 hover:underline">Review now →</Link>
        </div>
      </div>

      {plan.suggestions.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-100">Suggested actions</h2>
          <div className="space-y-3">
            {plan.suggestions.map((s, i) => (
              <div key={i} className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow flex items-center gap-4">
                <span className="text-2xl">{s.icon || '✅'}</span>
                <div className="flex-1">
                  <div className="font-medium text-slate-800 dark:text-slate-100">{s.action}</div>
                  {s.priority && <div className="text-xs text-slate-500">Priority: {s.priority}</div>}
                </div>
                {s.link && <Link to={s.link} className="text-indigo-600 hover:underline">Go</Link>}
              </div>
            ))}
          </div>
        </section>
      )}

      {plan.upcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-100">Up next</h2>
          <div className="space-y-2">
            {plan.upcoming.map((u) => (
              <div key={u.id} className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow flex items-center justify-between">
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-100">{u.front}</div>
                  <div className="text-xs text-slate-500">{u.subject} · {u.difficulty}</div>
                </div>
                <Link to="/flashcards" className="text-indigo-600 hover:underline text-sm">Review</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {plan.dailyByte && (
        <section>
          <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-100">Daily byte</h2>
          <div className="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-400 p-5 rounded-r-xl">
            <div className="font-semibold text-amber-900 dark:text-amber-100">{plan.dailyByte.title}</div>
            <p className="text-amber-800 dark:text-amber-200 mt-1">{plan.dailyByte.content}</p>
            {plan.dailyByte.source && <div className="text-xs text-amber-600 mt-2">Source: {plan.dailyByte.source}</div>}
          </div>
        </section>
      )}
    </div>
  );
};

export default SmartPlanner;
