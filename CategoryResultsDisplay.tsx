import React from 'react';
import type { RetailerSearchLink } from '../types';
import { RetailerLinkCard } from './RetailerLinkCard';

interface CategoryResultsDisplayProps {
  links: RetailerSearchLink[];
  categoryName: string;
  onNewSearch: () => void;
}

export const CategoryResultsDisplay: React.FC<CategoryResultsDisplayProps> = ({ links, categoryName, onNewSearch }) => {
  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-xl">
          <h2 className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-slate-100 mb-1">
            Showing sites for <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-emerald-500">"{categoryName}"</span>
          </h2>
          <p className="text-slate-900 dark:text-slate-400">
            Found {links.length} online stores where you can browse and buy.
          </p>
        </div>
        <button
          onClick={onNewSearch}
          className="px-5 py-2 border-2 border-cyan-500 text-cyan-500 dark:border-cyan-400 dark:text-cyan-400 font-bold rounded-lg hover:bg-cyan-500 hover:text-white dark:hover:bg-cyan-400 dark:hover:text-slate-900 transition-all duration-200 flex-shrink-0 mt-4 sm:mt-0"
        >
          New Search
        </button>
      </div>
      {links.length > 0 ? (
        <div className="space-y-4">
            {links.map((link) => (
                <RetailerLinkCard key={link.searchUrl} link={link} />
            ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-200">No Relevant Retailers Found</h3>
            <p className="mt-1 text-slate-700 dark:text-slate-400">We couldn't find any stores in our list for this category.</p>
        </div>
      )}
    </div>
  );
};