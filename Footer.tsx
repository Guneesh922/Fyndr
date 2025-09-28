import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white/60 dark:bg-slate-950/60 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800 transition-colors duration-300">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-center items-center text-center gap-6">
          <div className="text-sm text-slate-900 dark:text-slate-400">
            <p>Powered by Google's Generative AI.</p>
            <p>Prices and availability are subject to change.</p>
          </div>
        </div>
      </div>
    </footer>
  );
};