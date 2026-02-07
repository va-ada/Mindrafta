import React from 'react';

interface CardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  title,
  subtitle,
  icon,
  interactive = false,
  onClick,
  className = ''
}) => {
  const baseStyles = 'bg-white/70 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 rounded-3xl p-8 shadow-xl transition-all duration-300';
  const interactiveStyles = interactive ? 'hover:border-indigo-500/50 hover:-translate-y-1 hover:shadow-2xl cursor-pointer' : '';

  return (
    <div
      className={`${baseStyles} ${interactiveStyles} ${className}`}
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      {(title || icon) && (
        <div className="flex items-start gap-4 mb-6">
          {icon && (
            <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              {icon}
            </div>
          )}
          <div className="flex-1">
            {title && (
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-1">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-base text-slate-600 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      )}
      <div className="text-slate-700 dark:text-slate-300">
        {children}
      </div>
    </div>
  );
};
