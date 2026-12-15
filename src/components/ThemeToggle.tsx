'use client';

import React from 'react';
import { useTheme } from '@/context/ThemeContext';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
  showLabel = true,
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all select-none shadow-sm ${
        theme === 'dark'
          ? 'bg-aditya-navy-950 hover:bg-aditya-navy-800 text-aditya-gold-light border-slate-700/80 hover:border-aditya-gold/50'
          : 'bg-white hover:bg-slate-50 text-amber-600 border-slate-300 hover:border-amber-400 shadow-sm'
      } ${className}`}
      title={theme === 'dark' ? 'Switch to Crisp Bold Light Mode' : 'Switch to Sleek Light Black Theme'}
    >
      {theme === 'dark' ? (
        <>
          <Sun className="w-3.5 h-3.5 text-aditya-gold animate-spin-slow" />
          {showLabel && (
            <span className="text-xs font-bold text-slate-200">
              Light Mode
            </span>
          )}
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-slate-700" />
          {showLabel && (
            <span className="text-xs font-bold text-slate-700">
              Light Black
            </span>
          )}
        </>
      )}
    </button>
  );
};
