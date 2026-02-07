import React from 'react';
import { useNavigate } from 'react-router-dom';

interface QuickAccessItem {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  path: string;
  color: string;
}

interface QuickAccessGridProps {
  items: QuickAccessItem[];
}

export const QuickAccessGrid: React.FC<QuickAccessGridProps> = ({ items }) => {
  const navigate = useNavigate();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => navigate(item.path)}
          className="quick-access-btn group"
          aria-label={`Go to ${item.title}`}
        >
          <div className={`w-16 h-16 rounded-2xl ${item.color} flex items-center justify-center text-white text-3xl group-hover:scale-110 transition-transform duration-200`}>
            {item.icon}
          </div>
          <div className="text-center">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">
              {item.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
              {item.description}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
};
