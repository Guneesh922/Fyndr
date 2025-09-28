import React from 'react';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  onAskShopyClick: () => void;
  onHomeClick: () => void;
}

const ShopyIcon: React.FC<{onClick: () => void}> = ({ onClick }) => (
  <button 
    onClick={onClick} 
    aria-label="Ask Shopy for help" 
    className="p-2 bg-slate-100 dark:bg-slate-800/50 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 dark:focus:ring-offset-slate-950 transition-all group"
  >
    <svg 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="1.5" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      xmlns="http://www.w3.org/2000/svg" 
      className="text-slate-800 dark:text-slate-100 transition-transform duration-300 group-hover:rotate-45"
    >
      <path d="M 9,9 Q 12,3 15,9" />
      <path d="M 15,9 Q 21,12 15,15" />
      <path d="M 15,15 Q 12,21 9,15" />
      <path d="M 9,15 Q 3,12 9,9" />
    </svg>
  </button>
);

export const Header: React.FC<HeaderProps> = ({ onAskShopyClick, onHomeClick }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/60 dark:bg-slate-950/60 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800 transition-colors duration-300">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          <button onClick={onHomeClick} className="focus:outline-none" aria-label="Go to homepage">
             <h1 className="text-3xl font-black tracking-tighter">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-emerald-500">
                    Fyndr
                </span>
             </h1>
          </button>
          <div className="flex items-center gap-4">
            <ShopyIcon onClick={onAskShopyClick} />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
};