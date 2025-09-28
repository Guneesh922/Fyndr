import React, { useState, useEffect, useRef } from 'react';

interface PriceAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSetAlert: (price: number) => void;
  productName: string;
}

export const PriceAlertModal: React.FC<PriceAlertModalProps> = ({ isOpen, onClose, onSetAlert, productName }) => {
  const [targetPrice, setTargetPrice] = useState('');
  const [error, setError] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
        setTargetPrice('');
        setError('');
        return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // Focus the input when the modal opens
    setTimeout(() => {
        const inputElement = modalRef.current?.querySelector('input');
        inputElement?.focus();
    }, 100);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(targetPrice);
    if (isNaN(price) || price <= 0) {
      setError('Please enter a valid price.');
      return;
    }
    setError('');
    onSetAlert(price);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="price-alert-title"
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-md p-6 relative transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          aria-label="Close"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="flex items-center gap-3 mb-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-cyan-100 dark:bg-cyan-900/50 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-cyan-600 dark:text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
            </div>
            <div>
                 <h2 id="price-alert-title" className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Set a Price Alert
                </h2>
                <p className="text-sm text-slate-800 dark:text-slate-400 truncate max-w-xs" title={productName}>
                    for "{productName}"
                </p>
            </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mt-6">
            <label htmlFor="targetPrice" className="block text-sm font-medium text-slate-900 dark:text-slate-300 mb-2">
              Notify me when the price is below:
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <span className="text-slate-500 sm:text-sm">₹</span>
              </div>
              <input
                type="number"
                id="targetPrice"
                name="targetPrice"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder="25,000"
                className="w-full pl-7 pr-4 py-2 text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
                required
                aria-describedby="price-error"
              />
            </div>
            {error && <p id="price-error" className="text-sm text-red-600 dark:text-red-400 mt-2">{error}</p>}
          </div>
          <div className="mt-8 flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 text-white font-bold rounded-lg shadow-lg hover:from-cyan-600 hover:to-emerald-600 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 transition-all duration-200"
            >
              Set Alert
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};