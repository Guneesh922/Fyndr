import React from 'react';

interface ClarificationPromptProps {
  productName: string;
  onContinueToChat: () => void;
  onContinueToSearch: () => void;
}

export const ClarificationPrompt: React.FC<ClarificationPromptProps> = ({ productName, onContinueToChat, onContinueToSearch }) => {
  return (
    <div className="text-center bg-white dark:bg-slate-900/50 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg animate-fade-in">
      <h2 className="text-2xl font-bold mb-3 text-slate-900 dark:text-slate-200">
        Help us narrow it down!
      </h2>
      <p className="text-slate-900 dark:text-slate-300 max-w-lg mx-auto mb-6">
        Your search for <span className="font-bold text-cyan-500 dark:text-cyan-400">"{productName}"</span> is quite broad. To find the best prices, we need to know the exact model.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <button
          onClick={onContinueToChat}
          className="flex-1 flex items-center justify-center gap-3 px-6 py-3 bg-gradient-to-r from-cyan-500 to-emerald-500 text-white font-bold text-lg rounded-xl shadow-lg hover:from-cyan-600 hover:to-emerald-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-all duration-200 transform hover:scale-105"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Chat with Shopy to Specify
        </button>
        <button
          onClick={onContinueToSearch}
          className="flex-1 px-6 py-3 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-semibold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
        >
          Explore All Models
        </button>
      </div>
    </div>
  );
};