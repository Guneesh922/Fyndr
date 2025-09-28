import React, { useState, useEffect } from 'react';

interface SearchBarProps {
  onSearch: () => void;
  isLoading: boolean;
  query: string;
  onQueryChange: (newQuery: string) => void;
  mode: 'search' | 'chat';
}

const searchExamples = [
  "iPhone 15 Pro",
  "Sony WH-1000XM5 headphones",
  "laptops for programming",
  "Nike running shoes for men"
];

export const SearchBar: React.FC<SearchBarProps> = ({ 
  onSearch, 
  isLoading, 
  query, 
  onQueryChange,
  mode
}) => {
  const [exampleIndex, setExampleIndex] = useState(0);

  useEffect(() => {
    if (mode === 'search') {
      const intervalId = setInterval(() => {
        setExampleIndex(prevIndex => (prevIndex + 1) % searchExamples.length);
      }, 3000); // Change example every 3 seconds

      return () => clearInterval(intervalId); // Cleanup interval on component unmount
    }
  }, [mode]);

  const placeholderText = mode === 'search' 
    ? `Search for a product (e.g., '${searchExamples[exampleIndex]}')` 
    : "Send a message...";

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (query.trim()) {
        onSearch();
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="w-full">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={placeholderText}
          className="w-full pl-5 pr-28 py-4 text-lg text-slate-900 dark:text-slate-100 bg-white/70 dark:bg-slate-800/70 backdrop-blur-lg border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none transition-all duration-200 ease-in-out shadow-lg dark:placeholder-slate-400"
          disabled={isLoading}
        />
        <div className="absolute inset-y-0 right-2 flex items-center">
          <button
            type="submit"
            disabled={isLoading || !query}
            className="flex items-center justify-center px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 text-white font-bold text-lg rounded-xl shadow-lg hover:from-cyan-600 hover:to-emerald-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800 transition-all duration-200 ease-in-out disabled:from-slate-400 disabled:to-slate-400 dark:disabled:from-slate-600 dark:disabled:to-slate-600 disabled:cursor-not-allowed transform hover:scale-105 disabled:scale-100"
            aria-label={mode === 'chat' ? 'Send message' : 'Search'}
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              mode === 'chat' ? 'Send' : 'Go'
            )}
          </button>
        </div>
      </div>
    </form>
  );
};