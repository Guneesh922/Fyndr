import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { SearchFilters } from '../types';

interface FilterControlsProps {
    availableBrands: string[];
    filters: SearchFilters;
    onFiltersChange: (newFilters: SearchFilters) => void;
    priceRange: { min: number; max: number };
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

export const FilterControls: React.FC<FilterControlsProps> = ({
    availableBrands,
    filters,
    onFiltersChange,
    priceRange
}) => {
    const [isOpen, setIsOpen] = useState(false);
    
    // Internal state for the slider values to provide a smooth UX while dragging
    const [minValue, setMinValue] = useState(filters.price.min ?? priceRange.min);
    const [maxValue, setMaxValue] = useState(filters.price.max ?? priceRange.max);

    const trackRef = useRef<HTMLDivElement>(null);
    const minThumbRef = useRef<HTMLButtonElement>(null);
    const maxThumbRef = useRef<HTMLButtonElement>(null);
    const rangeRef = useRef<HTMLDivElement>(null);
    const activeThumb = useRef<'min' | 'max' | null>(null);

    // Sync internal state if parent filters change (e.g., from clearing or new search)
    useEffect(() => {
        setMinValue(filters.price.min ?? priceRange.min);
        setMaxValue(filters.price.max ?? priceRange.max);
    }, [filters.price, priceRange]);

    // Calculate percentage position for thumbs and range div
    const getPercent = useCallback((value: number) => {
        const range = priceRange.max - priceRange.min;
        if (range === 0) return 0;
        return ((value - priceRange.min) / range) * 100;
    }, [priceRange]);
    
    // Position thumbs and range highlight based on current values
    useEffect(() => {
        if (minThumbRef.current && maxThumbRef.current && rangeRef.current) {
            const minPercent = getPercent(minValue);
            const maxPercent = getPercent(maxValue);
            minThumbRef.current.style.left = `${minPercent}%`;
            maxThumbRef.current.style.left = `${maxPercent}%`;
            rangeRef.current.style.left = `${minPercent}%`;
            rangeRef.current.style.width = `${maxPercent - minPercent}%`;
        }
    }, [minValue, maxValue, getPercent]);

    const handleBrandToggle = (brand: string) => {
        const newBrands = filters.brands.includes(brand)
            ? filters.brands.filter(b => b !== brand)
            : [...filters.brands, brand];
        onFiltersChange({ ...filters, brands: newBrands });
    };

    // Mouse/touch move handler
    const handleDrag = useCallback((clientX: number) => {
        if (!activeThumb.current || !trackRef.current) return;
        
        const rect = trackRef.current.getBoundingClientRect();
        const percent = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
        const value = Math.round(priceRange.min + (percent / 100) * (priceRange.max - priceRange.min));

        if (activeThumb.current === 'min') {
            setMinValue(Math.min(value, maxValue - 1));
        } else {
            setMaxValue(Math.max(value, minValue + 1));
        }
    }, [priceRange, minValue, maxValue]);

    // End drag, commit changes
    const handleDragEnd = useCallback(() => {
        if (activeThumb.current) {
            activeThumb.current = null;
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('touchmove', handleTouchMove);
            document.removeEventListener('touchend', handleTouchEnd);
            onFiltersChange({ ...filters, price: { min: minValue, max: maxValue } });
        }
    }, [minValue, maxValue, filters, onFiltersChange]);

    const handleMouseMove = useCallback((e: MouseEvent) => handleDrag(e.clientX), [handleDrag]);
    const handleTouchMove = useCallback((e: TouchEvent) => handleDrag(e.touches[0].clientX), [handleDrag]);
    const handleMouseUp = useCallback(() => handleDragEnd(), [handleDragEnd]);
    const handleTouchEnd = useCallback(() => handleDragEnd(), [handleDragEnd]);

    // Start drag
    const handleDragStart = (thumb: 'min' | 'max', e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        activeThumb.current = thumb;
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        document.addEventListener('touchmove', handleTouchMove);
        document.addEventListener('touchend', handleTouchEnd);
    };

    // Keyboard controls for accessibility
    const handleKeyDown = (thumb: 'min' | 'max', e: React.KeyboardEvent) => {
        const step = (priceRange.max - priceRange.min) / 100; // 1% step
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            if (thumb === 'min') {
                setMinValue(v => Math.max(v - step, priceRange.min));
            } else {
                setMaxValue(v => Math.max(v - step, minValue + step));
            }
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (thumb === 'min') {
                setMinValue(v => Math.min(v + step, maxValue - step));
            } else {
                setMaxValue(v => Math.min(v + step, priceRange.max));
            }
        }
    };
    const handleKeyUp = (e: React.KeyboardEvent) => {
         if (e.key.startsWith('Arrow')) {
            onFiltersChange({ ...filters, price: { min: Math.round(minValue), max: Math.round(maxValue) } });
         }
    };


    const clearFilters = () => {
        onFiltersChange({ price: { min: null, max: null }, brands: [] });
    };

    const areFiltersActive = filters.brands.length > 0 || filters.price.min !== null || filters.price.max !== null;

    return (
        <div className="bg-white dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-xl transition-all duration-300">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-4 text-left"
                aria-expanded={isOpen}
                aria-controls="filter-panel"
            >
                <div className="flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-cyan-500 dark:text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                    </svg>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Filter Results</h3>
                    {areFiltersActive && <div className="w-2 h-2 bg-green-500 rounded-full"></div>}
                </div>
                <div className="flex items-center gap-4">
                    {areFiltersActive && (
                        <button
                          onClick={(e) => { e.stopPropagation(); clearFilters(); }}
                          className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                        >
                          Clear All
                        </button>
                    )}
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 text-slate-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </button>

            {isOpen && (
                <div id="filter-panel" className="p-4 border-t border-slate-200 dark:border-slate-800 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Price Range Slider */}
                        <div>
                            <h4 className="font-semibold mb-3 text-slate-900 dark:text-slate-300">Price Range</h4>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/50 px-2 py-1 rounded-md">{formatCurrency(Math.round(minValue))}</span>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/50 px-2 py-1 rounded-md">{formatCurrency(Math.round(maxValue))}</span>
                            </div>
                            <div ref={trackRef} className="relative w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full mt-4">
                                <div ref={rangeRef} className="absolute h-2 bg-cyan-500 rounded-full"></div>
                                <button
                                    ref={minThumbRef}
                                    onMouseDown={(e) => handleDragStart('min', e)}
                                    onTouchStart={(e) => handleDragStart('min', e)}
                                    onKeyDown={(e) => handleKeyDown('min', e)}
                                    onKeyUp={handleKeyUp}
                                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 bg-white dark:bg-slate-300 border-2 border-cyan-500 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 dark:focus:ring-offset-slate-900"
                                    aria-label="Minimum price"
                                    aria-valuemin={priceRange.min}
                                    aria-valuemax={priceRange.max}
                                    aria-valuenow={Math.round(minValue)}
                                ></button>
                                <button
                                    ref={maxThumbRef}
                                    onMouseDown={(e) => handleDragStart('max', e)}
                                    onTouchStart={(e) => handleDragStart('max', e)}
                                    onKeyDown={(e) => handleKeyDown('max', e)}
                                    onKeyUp={handleKeyUp}
                                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 bg-white dark:bg-slate-300 border-2 border-cyan-500 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 dark:focus:ring-offset-slate-900"
                                    aria-label="Maximum price"
                                    aria-valuemin={priceRange.min}
                                    aria-valuemax={priceRange.max}
                                    aria-valuenow={Math.round(maxValue)}
                                ></button>
                            </div>
                        </div>

                        {/* Brand/Retailer Filter */}
                        <div>
                            <h4 className="font-semibold mb-2 text-slate-900 dark:text-slate-300">Brands & Retailers</h4>
                            <div className="max-h-40 overflow-y-auto space-y-1 pr-2">
                                {availableBrands.map(brand => (
                                    <label key={brand} className="flex items-center space-x-3 cursor-pointer p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800/50">
                                        <input
                                            type="checkbox"
                                            checked={filters.brands.includes(brand)}
                                            onChange={() => handleBrandToggle(brand)}
                                            className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                                        />
                                        <span className="text-slate-900 dark:text-slate-300">{brand}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};