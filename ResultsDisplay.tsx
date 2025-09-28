import React, { useMemo, useState } from 'react';
import type { RetailerSearchLink, SearchFilters } from '../types';
import { RetailerLinkCard } from './RetailerLinkCard';
import { FilterControls } from './FilterControls';
import { PriceAlertModal } from './PriceAlertModal';
import { Toast } from './Toast';

interface ResultsDisplayProps {
  links: RetailerSearchLink[];
  productName: string;
  onNewSearch: () => void;
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
}

// Helper to parse price string to a number for comparison
const parsePrice = (price: string): number | null => {
  if (!price) return null;
  // Removes currency symbols, commas, and keeps decimal points for parsing.
  const numString = price.replace(/[^0-9.]/g, '');
  if (!numString) return null;
  return parseFloat(numString);
};

// Helper to get a consistent brand/retailer name from the link
const getBrandName = (retailerName: string): string => {
    if (retailerName.toLowerCase().includes('official website')) {
        return retailerName.replace(/ official website/i, '').trim();
    }
    return retailerName;
};

const formatCurrency = (value: number | null) => {
    if (value === null) return '';
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};


export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ links, productName, onNewSearch, filters, onFiltersChange }) => {
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'name_asc'>('relevance');
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertConfirmation, setAlertConfirmation] = useState<string | null>(null);

  const { availableBrands, priceRange } = useMemo(() => {
    const brands = new Set<string>();
    const prices: number[] = [];
    links.forEach(link => {
        brands.add(getBrandName(link.retailerName));
        const price = parsePrice(link.price);
        if (price !== null && price > 0) {
            prices.push(price);
        }
    });
    const min = prices.length > 0 ? Math.floor(Math.min(...prices)) : 0;
    const max = prices.length > 0 ? Math.ceil(Math.max(...prices)) : 100000;
    return {
        availableBrands: Array.from(brands).sort(),
        priceRange: { min, max }
    };
  }, [links]);

  const filteredLinks = useMemo(() => {
    return links.filter(link => {
        // Brand filter logic
        if (filters.brands.length > 0) {
            const brand = getBrandName(link.retailerName);
            if (!filters.brands.includes(brand)) {
                return false;
            }
        }

        // Price filter logic
        const price = parsePrice(link.price);
        if (price !== null) { // Only filter items with a valid price
            const { min, max } = filters.price;
            if (min !== null && price < min) return false;
            if (max !== null && price > max) return false;
        }

        return true;
    });
  }, [links, filters]);

  const sortedAndFilteredLinks = useMemo(() => {
    const sorted = [...filteredLinks];

    if (sortBy === 'relevance') {
        return sorted;
    }

    sorted.sort((a, b) => {
        if (sortBy.startsWith('price_')) {
            const priceA = parsePrice(a.price);
            const priceB = parsePrice(b.price);
            
            // Items without a valid price are sorted to the bottom
            if (priceA === null && priceB === null) return 0;
            if (priceA === null) return 1;
            if (priceB === null) return -1;
            
            return sortBy === 'price_asc' ? priceA - priceB : priceB - priceA;
        }

        if (sortBy === 'name_asc') {
            return a.retailerName.localeCompare(b.retailerName);
        }

        return 0;
    });

    return sorted;
  }, [filteredLinks, sortBy]);

  // Find the best price among the *filtered* links
  const pricedLinks = filteredLinks
    .map(link => ({ ...link, numericPrice: parsePrice(link.price) }))
    .filter(link => link.numericPrice !== null && link.numericPrice > 0);

  const bestPrice = pricedLinks.length > 0
    ? Math.min(...pricedLinks.map(link => link.numericPrice as number))
    : null;

  const areFiltersActive = filters.brands.length > 0 || filters.price.min !== null || filters.price.max !== null;

  const handleSetAlert = (targetPrice: number) => {
    setIsAlertModalOpen(false);
    setAlertConfirmation(`Alert set! We'll notify you when "${productName}" is available for ${formatCurrency(targetPrice)} or less.`);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <h2 className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-slate-100 mb-2 sm:mb-0 max-w-xl">
          Search for <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-emerald-500">"{productName}"</span>
        </h2>
        <div className="flex flex-col sm:flex-row gap-3 mt-4 sm:mt-0">
          <button
            onClick={() => setIsAlertModalOpen(true)}
            className="flex-shrink-0 px-5 py-2 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-300 font-bold rounded-lg hover:bg-cyan-200/70 dark:hover:bg-cyan-900/60 transition-all duration-200 flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            Set Price Alert
          </button>
          <button
            onClick={onNewSearch}
            className="flex-shrink-0 px-5 py-2 border-2 border-cyan-500 text-cyan-500 dark:border-cyan-400 dark:text-cyan-400 font-bold rounded-lg hover:bg-cyan-500 hover:text-white dark:hover:bg-cyan-400 dark:hover:text-slate-900 transition-all duration-200"
          >
            New Search
          </button>
        </div>
      </div>
      
      <FilterControls
          availableBrands={availableBrands}
          filters={filters}
          onFiltersChange={onFiltersChange}
          priceRange={priceRange}
      />
      
      {/* Results Count and Sort Dropdown */}
      <div className="flex flex-col sm:flex-row justify-between items-center mt-6 mb-2 gap-4">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-300 w-full sm:w-auto text-center sm:text-left">
          {filteredLinks.length} {filteredLinks.length === 1 ? 'result' : 'results'} found
        </p>
        <div className="flex items-center gap-2 w-full sm:w-auto">
            <label htmlFor="sort-by" className="text-sm font-medium text-slate-900 dark:text-slate-300 whitespace-nowrap">
                Sort by:
            </label>
            <select
                id="sort-by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full sm:w-auto bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-sm pl-3 pr-10 py-2 text-left text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500 sm:text-sm"
            >
                <option value="relevance">Relevance</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Retailer: A-Z</option>
            </select>
        </div>
      </div>

      {sortedAndFilteredLinks.length > 0 ? (
        <div className="space-y-4 mt-4">
            {sortedAndFilteredLinks.map((link) => (
                <RetailerLinkCard 
                    key={link.searchUrl} 
                    link={link} 
                    isBestPrice={bestPrice !== null && parsePrice(link.price) === bestPrice}
                />
            ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 mt-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-200">
              {areFiltersActive ? "No Results Match Your Filters" : "No Online Retailers Found"}
            </h3>
            <p className="mt-1 text-slate-700 dark:text-slate-400">
              {areFiltersActive ? "Try adjusting or clearing your filters to see more results." : "We couldn't find this product available for sale online right now."}
            </p>
        </div>
      )}

      <PriceAlertModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        onSetAlert={handleSetAlert}
        productName={productName}
      />
      
      {alertConfirmation && (
        <Toast 
          message={alertConfirmation} 
          onClose={() => setAlertConfirmation(null)} 
        />
      )}
    </div>
  );
};