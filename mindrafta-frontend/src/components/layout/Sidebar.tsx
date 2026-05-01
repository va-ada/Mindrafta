import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  toggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, toggleSidebar }) => {
  const { user } = useAuth();

  const navItems = [
    {
      category: 'Main',
      items: [
        { path: '/dashboard', label: 'Dashboard', icon: '🏠', description: 'Your learning hub' },
        { path: '/ai-studio', label: 'AI Studio', icon: '🤖', description: 'Chat with AI' },
      ]
    },
    {
      category: 'Notes & Content',
      items: [
        { path: '/audio-notes', label: 'Audio to Notes', icon: '🎤', description: 'Record lectures' },
        { path: '/upload', label: 'Upload Files', icon: '📤', description: 'Add documents' },
        { path: '/my-notes', label: 'My Notes', icon: '📝', description: 'View all notes' },
      ]
    },
    {
      category: 'Study Tools',
      items: [
        { path: '/flashcards', label: 'Flashcards', icon: '🗂️', description: 'Study flashcards' },
        { path: '/quizzes', label: 'Quizzes', icon: '✏️', description: 'Test yourself' },
        { path: '/concept-maps', label: 'Concept Maps', icon: '🗺️', description: 'Visual learning' },
      ]
    },
    {
      category: 'Advanced',
      items: [
        { path: '/smart-planner', label: 'Smart Planner', icon: '📅', description: 'Today\'s study plan' },
        { path: '/explain', label: 'Explain Differently', icon: '💡', description: '3-level explanations' },
        { path: '/advanced-tools', label: 'All Tools', icon: '🧰', description: 'Extra study features' },
      ]
    },
    {
      category: 'Social',
      items: [
        { path: '/classroom', label: 'Classroom', icon: '👥', description: 'Collaborate' },
        { path: '/friends', label: 'Friends', icon: '👫', description: 'Connect' },
      ]
    },
    {
      category: 'You',
      items: [
        { path: '/profile', label: 'Profile', icon: '👤', description: 'Edit your details' },
        { path: '/history', label: 'Activity', icon: '📜', description: 'See past sessions' },
      ]
    }
  ];

  if (!user) return null;

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-screen w-80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl
          border-r border-slate-200 dark:border-slate-700 z-50
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static overflow-y-auto
        `}
        aria-label="Main navigation"
      >
        <div className="p-6">
          {/* Logo */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold">
                M
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                  Mindrafta
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  AI Learning Co-Pilot
                </p>
              </div>
            </div>
            <button
              onClick={toggleSidebar}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close menu"
            >
              ✕
            </button>
          </div>

          {/* Navigation */}
          <nav className="space-y-8">
            {navItems.map((category) => (
              <div key={category.category}>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 px-4">
                  {category.category}
                </h3>
                <div className="space-y-1">
                  {category.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => window.innerWidth < 1024 && toggleSidebar()}
                      className={({ isActive }) =>
                        `nav-item ${isActive ? 'nav-item-active' : ''}`
                      }
                    >
                      <span className="text-2xl" role="img" aria-label={item.label}>
                        {item.icon}
                      </span>
                      <div className="flex-1">
                        <div className="font-semibold">{item.label}</div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                          {item.description}
                        </div>
                      </div>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* User Info */}
          <div className="mt-8 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {user.name}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {user.email}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
