import React, { useState, useEffect, useMemo } from 'react';

interface LoaderProps {
    title?: string;
    message?: string | string[];
}

export const Loader: React.FC<LoaderProps> = ({ 
    title = "Processing...", 
    message = "This might take a moment." 
}) => {
  const [messageIndex, setMessageIndex] = useState(0);

  // Memoize the messages array to ensure a stable reference unless the prop changes.
  const messages = useMemo(() => (
    Array.isArray(message) ? message : [message]
  ), [message]);
  
  useEffect(() => {
    // Only set up the interval if there's more than one message to cycle through
    if (messages.length > 1) {
      const interval = setInterval(() => {
        // Use functional update to avoid dependency on messageIndex
        setMessageIndex(prevIndex => (prevIndex + 1) % messages.length);
      }, 3000); // Change message every 3 seconds

      // Cleanup function to clear the interval when the component unmounts
      return () => clearInterval(interval);
    }
  }, [messages]); // Depend on the memoized array reference

  return (
    <div className="flex flex-col items-center justify-center text-center py-16">
      <svg className="animate-spin h-14 w-14 text-cyan-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <p className="mt-6 text-xl font-bold text-slate-900 dark:text-slate-200 tracking-wide">{title}</p>
      {/* We add a key to the paragraph. When the key changes, React re-mounts the component,
          which re-triggers the fade-in animation, creating a smooth transition effect.
          A fixed height (h-6) prevents the layout from shifting when message lengths differ. */}
      <p key={messageIndex} className="text-slate-900 dark:text-slate-400 mt-1 h-6 animate-fade-in">
          {messages[messageIndex]}
      </p>
    </div>
  );
};