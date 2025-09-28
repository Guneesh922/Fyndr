import React from 'react';
import type { RetailerSearchLink } from '../types';

interface RetailerLinkCardProps {
  link: RetailerSearchLink;
  isBestPrice?: boolean;
}

const OfficialSiteIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
);

export const RetailerLinkCard: React.FC<RetailerLinkCardProps> = ({ link, isBestPrice = false }) => {
  const isOfficialSite = link.price === 'Official Site';
  const isCategorySearch = link.price === 'Shop Category';

  const priceValue = link.price || 'not found';
  const priceLower = priceValue.toLowerCase();
  
  const hasValidPrice = !['not found', 'price not found', 'product not available', 'official site', 'shop category'].includes(priceLower);

  const unavailableMessage = priceLower === 'product not available' 
    ? 'Not Available' 
    : 'No Price';

  const buttonText = isOfficialSite ? 'Visit Site' : isCategorySearch ? 'Go to Store' : 'Go to Store';

  return (
    <div className={`relative p-4 rounded-xl border transition-all duration-300 transform hover:scale-[1.02] hover:shadow-lg ${isBestPrice ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'bg-white dark:bg-slate-900/30 border-slate-200 dark:border-slate-800'}`}>
      
      {isBestPrice && (
        <div className="absolute top-0 right-4 transform -translate-y-1/2 px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full shadow-lg">
          Best Price
        </div>
      )}

      <div className="flex items-center gap-4 sm:gap-6 w-full">
        {/* Main Content */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
          {/* Left side of content: Retailer Name + Price */}
          <div className="flex-grow min-w-0">
            <div className="flex items-center gap-3">
              {isOfficialSite && <OfficialSiteIcon />}
              <p className="font-bold text-lg text-slate-900 dark:text-slate-100 truncate" title={link.retailerName}>
                {link.retailerName}
              </p>
            </div>
            <div className="mt-1">
              {hasValidPrice ? (
                <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 leading-none">
                  {link.price}
                </p>
              ) : (
                <div className="px-3 py-1 text-sm font-semibold text-slate-800 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/50 rounded-full w-fit mt-2">
                  {isOfficialSite ? 'Official Brand' : isCategorySearch ? 'Category' : unavailableMessage}
                </div>
              )}
            </div>
          </div>

          {/* Right side of content: Action Button */}
          <div className="flex-shrink-0 w-full sm:w-auto">
            <a
              href={link.searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center w-full sm:w-auto px-5 py-3 bg-cyan-600 text-white font-bold rounded-lg hover:bg-cyan-700 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-all duration-200"
              aria-label={`Search for this product on ${link.retailerName}`}
            >
              <span>{buttonText}</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};