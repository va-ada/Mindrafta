import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { apiFetchDashboardData, apiGetStreakData } from '../api/api';
import { Note, Quiz, Flashcard, User } from '../types/common';
import GlassCard from '../components/common/GlassCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import SmartAgenda from '../components/common/SmartAgenda';
import StreakWidget from '../components/common/StreakWidget';
import './Dashboard.css';

interface DashboardData {
  recentNotes: Note[];
  recentQuizzes: Quiz[];
  recentFlashcards: Flashcard[];
  stats: User['stats'];
  upcomingDeadlines: Array<{ id: string; title: string; date: string; type: string }>;
  achievements: Array<{ id: string; title: string; description: string; unlockedAt: string }>;
  studySessions: Array<{ id: string; type: string; resourceId: string; startTime: string; endTime?: string }>;
  smartAgenda?: {
    focus: string;
    suggestions: Array<{ icon: string; action: string; priority: 'high' | 'medium' | 'low'; link: string }>;
    dailyByte: { title: string; content: string; source: string | null };
    streak: number;
  };
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [streakData, setStreakData] = useState<{
    currentStreak: number;
    longestStreak: number;
    totalXP: number;
    badges: Array<{ id: string; name: string; description: string }>;
    recentActivities?: Array<{ type: string; xp: number; timestamp: string }>;
  } | null>(null);

  const quickActions = [
    { to: '/audio-notes', icon: '🎤', label: 'Record', description: 'Audio to Notes' },
    { to: '/upload', icon: '📁', label: 'Upload', description: 'Process Files' },
    { to: '/ai-studio', icon: '✨', label: 'Create', description: 'AI Studio' },
    { to: '/flashcards', icon: '🎯', label: 'Study', description: 'Flashcards' },
    { to: '/quizzes', icon: '📝', label: 'Quiz', description: 'Test Knowledge' },
    { to: '/concept-maps', icon: '🧠', label: 'Map', description: 'Visual Learning' },
    { to: '/friends', icon: '👥', label: 'Social', description: 'Friends' },
    { to: '/classroom', icon: '🏫', label: 'Class', description: 'Study Groups' }
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await apiFetchDashboardData();

        let responseData: any;
        if (response.data.success) {
          responseData = response.data.data;
        } else {
          responseData = response.data;
        }

        const transformedData: DashboardData = {
          recentNotes: (responseData as any)?.recentNotes || [],
          recentQuizzes: (responseData as any)?.recentQuizzes || [],
          recentFlashcards: (responseData as any)?.recentFlashcards || [],
          stats: (responseData as any)?.stats || {
            notes: 0,
            recordings: 0,
            totalNotes: 0,
            totalFlashcards: 0,
            totalQuizzes: 0,
            studyStreak: 0,
            totalStudyTime: 0
          },
          upcomingDeadlines: (responseData as any)?.upcomingDeadlines || [],
          achievements: (responseData as any)?.achievements || [],
          studySessions: (responseData as any)?.studySessions || [],
          smartAgenda: (responseData as any)?.smartAgenda || null
        };

        setData(transformedData);
      } catch (error: any) {
        console.error("Failed to fetch dashboard data", error);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    const fetchStreakData = async () => {
      try {
        const response = await apiGetStreakData();
        if (response.data.success) {
          setStreakData(response.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch streak data:', err);
      }
    };

    fetchData();
    fetchStreakData();
  }, []);

  if (loading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="dashboard-container">
        <GlassCard className="error-message">
          <h3>Unable to load dashboard</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Try Again</button>
        </GlassCard>
      </div>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="dashboard-container">
      <motion.div
        className="dashboard-grid"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >

        {/* Welcome Area */}
        <motion.div className="area-welcome" variants={itemVariants}>
          <div className="dashboard-header">
            <h1 className="dashboard-welcome">
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Scholar'}!
            </h1>
            <p className="dashboard-subtitle">
              Ready to expand your mind today?
            </p>
          </div>
        </motion.div>

        {/* Streak Widget Area */}
        <motion.div className="area-streak" variants={itemVariants}>
          {streakData && (
            <StreakWidget
              currentStreak={streakData.currentStreak}
              longestStreak={streakData.longestStreak}
              totalXP={streakData.totalXP}
              badges={streakData.badges}
            />
          )}
        </motion.div>

        {/* Stats Overview */}
        {data?.stats && (
          <motion.div className="area-stats" variants={itemVariants}>
            <div className="stats-grid">
              <GlassCard className="stat-card-inner" hoverEffect={true}>
                <div className="stat-icon">📚</div>
                <div className="stat-info">
                  <span className="stat-number">{data.stats.totalNotes || 0}</span>
                  <span className="stat-label">Notes</span>
                </div>
              </GlassCard>

              <GlassCard className="stat-card-inner" hoverEffect={true}>
                <div className="stat-icon">🎯</div>
                <div className="stat-info">
                  <span className="stat-number">{data.stats.totalFlashcards || 0}</span>
                  <span className="stat-label">Cards</span>
                </div>
              </GlassCard>

              <GlassCard className="stat-card-inner" hoverEffect={true}>
                <div className="stat-icon">📝</div>
                <div className="stat-info">
                  <span className="stat-number">{data.stats.totalQuizzes || 0}</span>
                  <span className="stat-label">Quizzes</span>
                </div>
              </GlassCard>

              <GlassCard className="stat-card-inner" hoverEffect={true}>
                <div className="stat-icon">🔥</div>
                <div className="stat-info">
                  <span className="stat-number">{data.stats.studyStreak || 0}</span>
                  <span className="stat-label">Streak</span>
                </div>
              </GlassCard>

              <GlassCard className="stat-card-inner" hoverEffect={true}>
                <div className="stat-icon">⏱️</div>
                <div className="stat-info">
                  <span className="stat-number">{Math.round((data.stats.totalStudyTime || 0) / 60)}h</span>
                  <span className="stat-label">Studied</span>
                </div>
              </GlassCard>
            </div>
          </motion.div>
        )}

        {/* Quick Actions */}
        <motion.div className="area-quick-actions" variants={itemVariants}>
          <GlassCard variant="clear">
            <h3 style={{ marginBottom: '1rem' }}>Quick Actions</h3>
            <div className="quick-actions-grid">
              {quickActions.map((action) => (
                <Link key={action.to} to={action.to} className="quick-action-card">
                  <div className="quick-action-icon">{action.icon}</div>
                  <span className="quick-action-label">{action.label}</span>
                </Link>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Smart Agenda / Suggestions */}
        {data?.smartAgenda && (
          <motion.div className="area-agenda" variants={itemVariants}>
            <SmartAgenda
              focus={data.smartAgenda.focus || "Let's get started!"}
              suggestions={data.smartAgenda.suggestions || []}
              dailyByte={data.smartAgenda.dailyByte || { title: '💡 Tip', content: 'Upload for tips!', source: null }}
              streak={streakData?.currentStreak || 0}
            />
          </motion.div>
        )}

        {/* Recent Notes */}
        <motion.div className="area-notes" variants={itemVariants}>
          <GlassCard>
            <h3 style={{ marginBottom: '1rem' }}>Recent Notes</h3>
            {data?.recentNotes && data.recentNotes.length > 0 ? (
              <div className="recent-items">
                {data.recentNotes.slice(0, 3).map(note => (
                  <div key={note.id} className="recent-item">
                    <div className="item-info">
                      <h4>{note.title.substring(0, 20)}...</h4>
                      <span className="item-meta">{new Date(note.createdAt).toLocaleDateString()}</span>
                    </div>
                    <Link to={`/notes/${note.id}`} className="item-action">View</Link>
                  </div>
                ))}
                <Link to="/my-notes" className="view-all-link">All Notes →</Link>
              </div>
            ) : (
              <p style={{ opacity: 0.6 }}>No notes yet.</p>
            )}
          </GlassCard>
        </motion.div>

        {/* Recent Flashcards */}
        <motion.div className="area-flashcards" variants={itemVariants}>
          <GlassCard>
            <h3 style={{ marginBottom: '1rem' }}>Due for Review</h3>
            {data?.recentFlashcards && data.recentFlashcards.length > 0 ? (
              <div className="recent-items">
                {data.recentFlashcards.slice(0, 3).map(card => (
                  <div key={card.id} className="recent-item">
                    <div className="item-info">
                      <h4>{card.front.substring(0, 20)}...</h4>
                      <span className="item-meta">{card.difficulty}</span>
                    </div>
                    <Link to="/flashcards" className="item-action">Study</Link>
                  </div>
                ))}
                <Link to="/flashcards" className="view-all-link">Study Now →</Link>
              </div>
            ) : (
              <p style={{ opacity: 0.6 }}>All caught up!</p>
            )}
          </GlassCard>
        </motion.div>

        {/* Achievements / Quizzes */}
        <motion.div className="area-quizzes" variants={itemVariants}>
          <GlassCard>
            <h3 style={{ marginBottom: '1rem' }}>Active Quizzes</h3>
            {data?.recentQuizzes && data.recentQuizzes.length > 0 ? (
              <div className="recent-items">
                {data.recentQuizzes.slice(0, 3).map(quiz => (
                  <div key={quiz.id} className="recent-item">
                    <div className="item-info">
                      <h4>{quiz.title.substring(0, 15)}...</h4>
                      <span className="item-meta">{quiz.questionsCount || 0} Qs</span>
                    </div>
                    <Link to={`/quizzes/${quiz.id}`} className="item-action">Start</Link>
                  </div>
                ))}
                <Link to="/quizzes" className="view-all-link">All Quizzes →</Link>
              </div>
            ) : (
              <p style={{ opacity: 0.6 }}>No quizzes active.</p>
            )}
          </GlassCard>
        </motion.div>

      </motion.div>
    </div>
  );
};

export default Dashboard;