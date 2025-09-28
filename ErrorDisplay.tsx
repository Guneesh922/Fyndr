import React from 'react';

interface ErrorDisplayProps {
  message: string;
  onRetry: () => void;
  onReset: () => void;
}

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message, onRetry, onReset }) => {
  return (
    <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-300 p-6 rounded-xl max-w-2xl mx-auto text-center shadow-sm">
       <div className="flex justify-center mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-red-400 dark:text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-xl font-bold mb-2 text-red-900 dark:text-red-200">Oops! Something went wrong.</h3>
      <p className="mb-6">{message}</p>
      <div className="flex justify-center gap-4">
        <button 
          onClick={onRetry}
          className="px-6 py-2 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600 transition-colors transform hover:scale-105"
        >
          Try Again
        </button>
        <button 
          onClick={onReset}
          className="px-6 py-2 bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
        >
          New Search
        </button>
      </div>
    </div>
  );
};