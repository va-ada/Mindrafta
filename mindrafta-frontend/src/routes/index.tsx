import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../context/AuthContext';
import { AIStatusProvider } from '../context/AIStatusContext';
import MainLayout from '../components/layout/MainLayout';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';

import Home from '../pages/Home';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import NewDashboard from '../pages/NewDashboard';
import Profile from '../pages/Profile';
import AudioToNotes from '../pages/AudioToNotes';
import UploadNotes from '../pages/UploadNotes';
import MyNotes from '../pages/MyNotes';
import AiStudio from '../pages/AiStudio';
import FlashcardsPage from '../pages/Flashcards';
import QuizPage from '../pages/Quizzes';
import ConceptMapsPage from '../pages/ConceptMaps';
import FriendsPage from '../pages/Friends';
import ClassroomPage from '../pages/Classroom';
import History from '../pages/History';
import AdvancedTools from '../pages/AdvancedTools';
import SmartPlanner from '../pages/SmartPlanner';
import ExplainDifferently from '../pages/ExplainDifferently';

const AppRouter: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
  });

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <Router>
      <AuthProvider>
        <AIStatusProvider>
          <Routes>
            <Route element={<MainLayout theme={theme} toggleTheme={toggleTheme} />}>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
              <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><NewDashboard /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/audio-notes" element={<ProtectedRoute><AudioToNotes /></ProtectedRoute>} />
              <Route path="/upload" element={<ProtectedRoute><UploadNotes /></ProtectedRoute>} />
              <Route path="/my-notes" element={<ProtectedRoute><MyNotes /></ProtectedRoute>} />
              <Route path="/ai-studio" element={<ProtectedRoute><AiStudio /></ProtectedRoute>} />
              <Route path="/flashcards" element={<ProtectedRoute><FlashcardsPage /></ProtectedRoute>} />
              <Route path="/quizzes" element={<ProtectedRoute><QuizPage /></ProtectedRoute>} />
              <Route path="/concept-maps" element={<ProtectedRoute><ConceptMapsPage /></ProtectedRoute>} />
              <Route path="/friends" element={<ProtectedRoute><FriendsPage /></ProtectedRoute>} />
              <Route path="/classroom" element={<ProtectedRoute><ClassroomPage /></ProtectedRoute>} />
              <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
              <Route path="/advanced-tools" element={<ProtectedRoute><AdvancedTools /></ProtectedRoute>} />
              <Route path="/smart-planner" element={<ProtectedRoute><SmartPlanner /></ProtectedRoute>} />
              <Route path="/explain" element={<ProtectedRoute><ExplainDifferently /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
          <Toaster position="top-right" />
        </AIStatusProvider>
      </AuthProvider>
    </Router>
  );
};

export default AppRouter;
