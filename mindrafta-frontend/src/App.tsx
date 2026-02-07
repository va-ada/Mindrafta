/*
-- This is the root component of the application.
-- The theme (dark/light mode) state and toggle logic are managed here
-- and passed down to the Navbar.
*/
import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import { AuthProvider } from './context/AuthContext';
import AppRouter from './routes';
import './App.css';

const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  };

  // Set the theme class on html element for Tailwind dark mode
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  return (
    <AuthProvider>
      <div className="app-layout">
        <Navbar theme={theme} toggleTheme={toggleTheme} />
        <main className="main-content">
          <AppRouter />
        </main>
      </div>
    </AuthProvider>
  );
}

export default App;