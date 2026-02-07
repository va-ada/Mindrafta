import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { apiFetchDashboardData, apiGetStreakData } from '../api/api';
import { QuickAccessGrid } from '../components/ui/QuickAccessGrid';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';

interface DashboardData {
  stats: {
    totalNotes: number;
    totalFlashcards: number;
    totalQuizzes: number;
    studyStreak: number;
    totalStudyTime: number;
  };
  recentNotes: any[];
  recentFlashcards: any[];
  recentQuizzes: any[];
}

const NewDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [streakData, setStreakData] = useState<{ currentStreak: number; totalXP: number } | null>(null);

  // Quick Access Items - Large, Clear, Easy to Find
  const quickAccessItems = [
    {
      id: 'ai-studio',
      title: 'AI Studio',
      description: 'Chat with AI to learn anything',
      icon: '🤖',
      path: '/ai-studio',
      color: 'bg-gradient-to-br from-indigo-500 to-purple-600'
    },
    {
      id: 'audio-notes',
      title: 'Record Lecture',
      description: 'Turn audio into smart notes',
      icon: '🎤',
      path: '/audio-notes',
      color: 'bg-gradient-to-br from-pink-500 to-rose-600'
    },
    {
      id: 'upload',
      title: 'Upload Files',
      description: 'Add PDFs, docs & more',
      icon: '📤',
      path: '/upload',
      color: 'bg-gradient-to-br from-cyan-500 to-blue-600'
    },
    {
      id: 'my-notes',
      title: 'My Notes',
      description: 'View all your notes',
      icon: '📝',
      path: '/my-notes',
      color: 'bg-gradient-to-br from-emerald-500 to-green-600'
    },
    {
      id: 'flashcards',
      title: 'Flashcards',
      description: 'Study with smart cards',
      icon: '🗂️',
      path: '/flashcards',
      color: 'bg-gradient-to-br from-amber-500 to-orange-600'
    },
    {
      id: 'quizzes',
      title: 'Quizzes',
      description: 'Test your knowledge',
      icon: '✏️',
      path: '/quizzes',
      color: 'bg-gradient-to-br from-violet-500 to-purple-600'
    },
    {
      id: 'concept-maps',
      title: 'Concept Maps',
      description: 'Visual learning maps',
      icon: '🗺️',
      path: '/concept-maps',
      color: 'bg-gradient-to-br from-teal-500 to-cyan-600'
    },
    {
      id: 'classroom',
      title: 'Classroom',
      description: 'Study with friends',
      icon: '👥',
      path: '/classroom',
      color: 'bg-gradient-to-br from-red-500 to-pink-600'
    }
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashboardRes, streakRes] = await Promise.all([
          apiFetchDashboardData(),
          apiGetStreakData().catch(() => null)
        ]);

        const responseData = dashboardRes.data.success ? dashboardRes.data.data : dashboardRes.data;
        setData({
          stats: responseData?.stats || {
            totalNotes: 0,
            totalFlashcards: 0,
            totalQuizzes: 0,
            studyStreak: 0,
            totalStudyTime: 0
          },
          recentNotes: responseData?.recentNotes || [],
          recentFlashcards: responseData?.recentFlashcards || [],
          recentQuizzes: responseData?.recentQuizzes || []
        });

        if (streakRes?.data.success) {
          setStreakData(streakRes.data.data);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen p-6 md:p-8 lg:p-12">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center md:text-left"
        >
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent mb-4">
            {getGreeting()}, {user?.name?.split(' ')[0] || 'Scholar'}!
          </h1>
          <p className="text-2xl text-slate-600 dark:text-slate-400">
            What would you like to learn today?
          </p>
        </motion.div>

        {/* Stats Overview - Large, Easy to Read */}
        {data?.stats && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-2 md:grid-cols-5 gap-4"
          >
            {[
              { label: 'Notes', value: data.stats.totalNotes, icon: '📚', color: 'from-blue-500 to-cyan-500' },
              { label: 'Flashcards', value: data.stats.totalFlashcards, icon: '🗂️', color: 'from-purple-500 to-pink-500' },
              { label: 'Quizzes', value: data.stats.totalQuizzes, icon: '✏️', color: 'from-green-500 to-emerald-500' },
              { label: 'Day Streak', value: data.stats.studyStreak, icon: '🔥', color: 'from-orange-500 to-red-500' },
              { label: 'Hours', value: Math.round((data.stats.totalStudyTime || 0) / 60), icon: '⏱️', color: 'from-indigo-500 to-purple-500' }
            ].map((stat) => (
              <Card key={stat.label} className="text-center">
                <div className={`text-4xl mb-3 bg-gradient-to-br ${stat.color} w-16 h-16 rounded-2xl flex items-center justify-center mx-auto`}>
                  {stat.icon}
                </div>
                <div className="text-4xl font-bold text-slate-800 dark:text-slate-100 mb-1">
                  {stat.value}
                </div>
                <div className="text-base text-slate-600 dark:text-slate-400">
                  {stat.label}
                </div>
              </Card>
            ))}
          </motion.div>
        )}

        {/* Streak Highlight */}
        {streakData && streakData.currentStreak > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-gradient-to-r from-orange-500 to-red-500 text-white border-none">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="text-6xl">🔥</div>
                  <div>
                    <h3 className="text-3xl font-bold">{streakData.currentStreak} Day Streak!</h3>
                    <p className="text-xl text-white/90">Keep up the amazing work!</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-bold">{streakData.totalXP}</div>
                  <div className="text-lg text-white/90">Total XP</div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}

        {/* Main Quick Access - Most Important Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-6">
            Quick Access
          </h2>
          <QuickAccessGrid items={quickAccessItems} />
        </motion.div>

        {/* Recent Activity - Secondary Information */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {/* Recent Notes */}
          <Card title="Recent Notes" icon="📝">
            {data?.recentNotes && data.recentNotes.length > 0 ? (
              <div className="space-y-3">
                {data.recentNotes.slice(0, 3).map((note: any) => (
                  <div key={note.id} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">
                      {note.title.substring(0, 30)}...
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {new Date(note.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-600 dark:text-slate-400">No notes yet. Start learning!</p>
            )}
          </Card>

          {/* Due Flashcards */}
          <Card title="Study Due" icon="🗂️">
            {data?.recentFlashcards && data.recentFlashcards.length > 0 ? (
              <div className="space-y-3">
                {data.recentFlashcards.slice(0, 3).map((card: any) => (
                  <div key={card.id} className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100">
                      {card.front.substring(0, 30)}...
                    </h4>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-600 dark:text-slate-400">All caught up! 🎉</p>
            )}
          </Card>

          {/* Active Quizzes */}
          <Card title="Active Quizzes" icon="✏️">
            {data?.recentQuizzes && data.recentQuizzes.length > 0 ? (
              <div className="space-y-3">
                {data.recentQuizzes.slice(0, 3).map((quiz: any) => (
                  <div key={quiz.id} className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                    <h4 className="font-semibold text-slate-800 dark:text-slate-100">
                      {quiz.title}
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {quiz.questionsCount || 0} questions
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-600 dark:text-slate-400">No active quizzes</p>
            )}
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default NewDashboard;
