import React from 'react';

export const HeroSection: React.FC = () => {
    return (
        <div className="text-center mb-8">
            <h2 className="text-5xl md:text-6xl font-black mb-4 tracking-tighter">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-emerald-500">
                    Find your perfect product.
                </span>
                <br />
                Fast.
            </h2>
            <p className="text-lg md:text-xl text-gray-900 dark:text-slate-200 max-w-2xl mx-auto [text-shadow:1px_1px_2px_rgba(0,0,0,0.25)] dark:[text-shadow:2px_2px_5px_rgba(0,0,0,0.5)]">
                Know what you want? Search directly. Need some help? Ask Shopy, your personal AI shopping assistant, to find the perfect product for you.
            </p>
        </div>
    );
}