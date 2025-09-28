import React from 'react';
import { useState, useCallback, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { ResultsDisplay } from './components/ResultsDisplay';
import { Loader } from './components/Loader';
import { ErrorDisplay } from './components/ErrorDisplay';
import { HeroSection } from './components/HeroSection';
import { chatService, searchForProduct, classifyQuery, searchForRetailersForCategory } from './services/geminiService';
import type { RetailerSearchLink, ChatMessage, SearchFilters } from './types';
import { ChatInterface } from './components/Chat/ChatInterface';
import { Footer } from './components/Footer';
import { SuggestedReplies } from './components/Chat/SuggestedReplies';
import { ClarificationPrompt } from './components/ClarificationPrompt';
import { CategoryResultsDisplay } from './components/CategoryResultsDisplay';

type AppMode = 'initial' | 'loading' | 'results' | 'chat' | 'clarification_needed' | 'category_results';

const getSearchUrl = (retailer: string, productName: string): string => {
  const encodedQuery = encodeURIComponent(productName);
  // Default to a generic Google search, which is a robust way to handle any retailer worldwide
  return `https://www.google.com/search?q=${encodeURIComponent(retailer)}+${encodedQuery}`;
};

const defaultFilters: SearchFilters = {
    price: { min: null, max: null },
    brands: []
};

const App: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [streamingMessage, setStreamingMessage] = useState<ChatMessage | null>(null);
  const [retailerLinks, setRetailerLinks] = useState<RetailerSearchLink[] | null>(null);
  const [identifiedProductName, setIdentifiedProductName] = useState<string | null>(null);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [appMode, setAppMode] = useState<AppMode>('initial');
  const [suggestedReplies, setSuggestedReplies] = useState<string[] | null>(null);
  const [categorySearchResults, setCategorySearchResults] = useState<{ categoryName: string; links: RetailerSearchLink[] } | null>(null);
  
  const IndianMarket = "India";

  const [filters, setFilters] = useState<SearchFilters>(() => {
    try {
        const savedFilters = localStorage.getItem('fyndr_filters');
        if (savedFilters) {
            const parsed = JSON.parse(savedFilters);
            // Basic validation to prevent app crashes from malformed data
            if (parsed.price && Array.isArray(parsed.brands)) {
                return parsed;
            }
        }
    } catch (error) {
        console.error("Failed to load filters from localStorage", error);
    }
    return defaultFilters;
  });

  const lastRequestController = useRef<AbortController | null>(null);
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
        localStorage.setItem('fyndr_filters', JSON.stringify(filters));
    } catch (error) {
        console.error("Failed to save filters to localStorage", error);
    }
  }, [filters]);

  const startChatConversation = useCallback(async (message: string, history: ChatMessage[]) => {
    if (lastRequestController.current) {
        lastRequestController.current.abort();
    }
    const controller = new AbortController();
    lastRequestController.current = controller;

    setError(null);
    setIsChatLoading(true);
    setStreamingMessage({ role: 'model', content: '' });

    try {
      await chatService.sendMessageStream(
        message,
        history,
        IndianMarket,
        controller.signal,
        (chunkText) => {
          setStreamingMessage(prev => prev ? { ...prev, content: prev.content + chunkText } : null);
        }
      );
    } catch (err: any) {
        if (err.name === 'AbortError') {
            console.log('Request aborted');
            return;
        }
        console.error(err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred. Please try again later.');
        setStreamingMessage(null);
    } finally {
      setIsChatLoading(false);
    }
  }, []);

  const handleSearch = useCallback(async (query: string, skipClassification = false) => {
    if (!query.trim()) return;

    // Reset state for a new search
    setError(null);
    setRetailerLinks(null);
    setIdentifiedProductName(query);
    setSuggestedReplies(null);
    setCategorySearchResults(null);
    setChatHistory([]);
    setSearchQuery(query);

    try {
      // Fast classification step to improve UX
      if (!skipClassification) {
        const queryType = await classifyQuery(query);

        if (queryType === 'GENERIC_CATEGORY') {
          setAppMode('loading');
          const result = await searchForRetailersForCategory(query, IndianMarket);
          const links = result.relevantRetailers.map(retailer => ({
              retailerName: retailer,
              searchUrl: getSearchUrl(retailer, result.categoryName),
              price: 'Shop Category'
          }));
          setCategorySearchResults({ categoryName: result.categoryName, links });
          setIdentifiedProductName(result.categoryName);
          setAppMode('category_results');
          return;
        }
        
        if (queryType === 'BROAD_CATEGORY' || queryType === 'AMBIGUOUS') {
          setAppMode('clarification_needed');
          return; // Stop and wait for user clarification
        }
      }

      // If query is specific or classification is skipped, proceed with full search
      setAppMode('loading');
      const result = await searchForProduct(query, IndianMarket);

      switch (result.searchResultType) {
        case 'PRODUCT_FOUND': {
          const invalidPriceStrings = ["not found", "price not found", "product not available"];
          let links = Object.entries(result.prices)
            .map(([retailer, price]) => ({
              retailerName: retailer,
              searchUrl: getSearchUrl(retailer, result.productName),
              price: price || "Not found",
            }))
            .filter(link => !invalidPriceStrings.includes(link.price.toLowerCase()));

          if (result.brandInfo?.name) {
            const { name, website, price } = result.brandInfo;
            let searchUrl: string;

            if (website && website.includes('.')) {
              // If the model returns a full URL or hostname, use it.
              searchUrl = website.startsWith('http') ? website : `https://${website}`;
            } else {
              // Fallback if no valid website is found by the model
              searchUrl = `https://www.google.com/search?q=${encodeURIComponent(name + ` official website ${IndianMarket}`)}`;
            }

            links.unshift({
              retailerName: `${name} Official Website`,
              searchUrl: searchUrl,
              price: price || "Official Site",
            });
          }
          
          setRetailerLinks(links);
          setIdentifiedProductName(result.productName);
          setAppMode('results');
          break;
        }

        case 'ALTERNATIVES_FOUND': {
          const introMessage: ChatMessage = {
            role: 'model',
            content: `It seems "${result.originalProductName}" is not readily available. But I found some great alternatives for you!`
          };
          const alternativesText = result.alternatives
            .map(alt => `- **${alt.name}:** ${alt.reason}`)
            .join('\n');
          const alternativesMessage: ChatMessage = {
            role: 'model',
            content: `Here are some excellent options:\n\n${alternativesText}\n\nWould you like me to find prices for one of these?`
          };
          
          const newSuggestions = result.alternatives.map(alt => `Find prices for ${alt.name}`).slice(0, 3);

          setChatHistory([introMessage, alternativesMessage]);
          setSuggestedReplies(newSuggestions);
          setAppMode('chat');
          break;
        }
        
        case 'BROAD_QUERY':
          setIdentifiedProductName(result.productName);
          setAppMode('clarification_needed');
          break;
      }
    } catch (err: any) {
      console.error("Search error:", err);
      setError(err instanceof Error ? err.message : "Sorry, I couldn't find information for that. Could you try rephrasing?");
      setAppMode('initial');
    }
  }, []);

  // Effect to commit the completed streaming message to chat history
  useEffect(() => {
    if (!isChatLoading && streamingMessage && streamingMessage.content) {
      let finalContent = streamingMessage.content;
      
      const suggestionMatch = finalContent.match(/\[SUGGESTIONS_JSON: (.*?)\]/s);
      if (suggestionMatch && suggestionMatch[1]) {
        finalContent = finalContent.replace(suggestionMatch[0], '').trim();
        try {
          let suggestionsJson = suggestionMatch[1].trim();
          let suggestions;

          try {
            suggestions = JSON.parse(suggestionsJson);
          } catch (parseError: any) {
            // Attempt to fix a common issue where the model omits the closing bracket of an array.
            const errorMsg = String(parseError?.message || '').toLowerCase();
            if (errorMsg.includes("unexpected end of json input") || errorMsg.includes("expected ']'")) {
              const trimmedJson = suggestionsJson.trim();
              // Heuristic: check if it looks like a truncated array of strings.
              if (trimmedJson.startsWith('[') && (trimmedJson.endsWith('"') || trimmedJson.endsWith('\''))) {
                console.warn("Attempting to fix truncated JSON from AI.");
                suggestions = JSON.parse(trimmedJson + ']');
              } else {
                throw parseError; // Re-throw if it's not the expected truncation error
              }
            } else {
              throw parseError; // Re-throw other parsing errors
            }
          }

          // Validate that the parsed result is a non-empty array of strings.
          if (Array.isArray(suggestions) && suggestions.length > 0 && suggestions.every(s => typeof s === 'string')) {
            setSuggestedReplies(suggestions);
          } else {
             setSuggestedReplies(null);
          }
        } catch (e) {
          console.error("Failed to parse suggestions JSON:", e, "Input:", suggestionMatch[1]);
          setSuggestedReplies(null);
        }
      } else {
        setSuggestedReplies(null);
      }

      const confirmationMatch = finalContent.match(/\[PRODUCT_CONFIRMED: (.*?)\]/);
      if (confirmationMatch && confirmationMatch[1]) {
        const productName = confirmationMatch[1].trim();
        const cleanedText = finalContent.replace(confirmationMatch[0], '').trim();
        
        const newHistoryMessages: ChatMessage[] = [];
        if (cleanedText) {
          newHistoryMessages.push({ role: 'model', content: cleanedText });
        }
        newHistoryMessages.push({
          role: 'model',
          content: `Great! Let me find the best prices for the "${productName}" for you...`
        });

        setChatHistory(prev => [...prev, ...newHistoryMessages]);
        
        transitionTimeoutRef.current = setTimeout(() => {
          handleSearch(productName, true); // Skip classification here
        }, 1000);

      } else {
        if (finalContent) {
           setChatHistory(prev => [...prev, { ...streamingMessage, content: finalContent }]);
        }
      }
      setStreamingMessage(null);
    }
  }, [isChatLoading, streamingMessage, handleSearch]);
  
  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  const handleSendMessage = useCallback(async (message: string) => {
      if (!message.trim() || isChatLoading) return;
      setSuggestedReplies(null);
      const newUserMessage: ChatMessage = { role: 'user', content: message };
      const newHistory = [...chatHistory, newUserMessage];
      setChatHistory(newHistory);
      setSearchQuery('');
      await startChatConversation(message, newHistory);
  }, [isChatLoading, startChatConversation, chatHistory]);
  
  const handleSuggestionClick = (suggestion: string) => {
    handleSendMessage(suggestion);
  };

  const handleAskShopy = useCallback(async (query: string) => {
    setAppMode('chat');
    setError(null);
    setSuggestedReplies(null);
    if (query.trim()) {
      const userMessage: ChatMessage = { role: 'user', content: query };
      setChatHistory([userMessage]);
      setSearchQuery('');
      await startChatConversation(query, [userMessage]);
    } else {
      setChatHistory([{ role: 'model', content: "Hello! What are you looking for today? I can help you find the perfect product. 😊" }]);
      setSuggestedReplies(["What are the best phones under ₹20,000?", "Compare laptops for programming", "I need noise-cancelling headphones"]);
    }
  }, [startChatConversation]);

  const handleReset = useCallback(() => {
    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current);
    }
    setAppMode('initial');
    setSearchQuery('');
    setChatHistory([]);
    setStreamingMessage(null);
    setRetailerLinks(null);
    setError(null);
    setIsChatLoading(false);
    setIdentifiedProductName(null);
    setSuggestedReplies(null);
    setCategorySearchResults(null);
    // Filters are intentionally NOT reset to persist user preferences
  }, []);

  const renderContent = () => {
    switch(appMode) {
      case 'initial':
        return <HeroSection />;
      case 'loading':
        return <Loader 
          title="Finding your product..." 
          message={[
              "Analyzing your request...",
              "Searching for the best deals...",
              "Comparing prices from top retailers...",
              "Checking for alternatives if needed...",
              "Almost there, just finalizing the details..."
          ]} 
        />;
      case 'category_results':
        if (categorySearchResults) {
            return <CategoryResultsDisplay
                categoryName={categorySearchResults.categoryName}
                links={categorySearchResults.links}
                onNewSearch={handleReset}
            />;
        }
        return <Loader title="Finding stores..." message={["Just a moment..."]} />;
      case 'clarification_needed':
        if (identifiedProductName) {
          return <ClarificationPrompt 
            productName={identifiedProductName}
            onContinueToChat={() => handleAskShopy(`I'm looking for a "${identifiedProductName}". Can you help me find the right one?`)}
            onContinueToSearch={() => handleSearch(identifiedProductName, true)}
          />
        }
        return <ErrorDisplay message="Something went wrong during clarification." onRetry={() => handleSearch(searchQuery)} onReset={handleReset} />;
      case 'chat':
        return (
          <ChatInterface 
            messages={chatHistory} 
            streamingMessage={streamingMessage}
            isLoading={isChatLoading} 
          />
        );
      case 'results':
        if (retailerLinks && identifiedProductName) {
          return (
            <div className="mt-4 animate-fade-in">
              <ResultsDisplay 
                links={retailerLinks} 
                productName={identifiedProductName} 
                onNewSearch={handleReset}
                filters={filters}
                onFiltersChange={setFilters}
              />
            </div>
          );
        }
        return <Loader 
          title="Preparing results..." 
          message={[ "Just a moment..." ]} 
        />;
      default:
        return <HeroSection />;
    }
  }
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header onAskShopyClick={() => handleAskShopy('')} onHomeClick={handleReset} />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12 flex flex-col">
        
        <div className="max-w-3xl mx-auto w-full flex-grow flex flex-col min-h-[500px]">
          {renderContent()}

          {error && !isChatLoading && appMode !== 'loading' && (
            <div className="my-4">
              <ErrorDisplay 
                message={error} 
                onRetry={() => {
                  if (appMode === 'chat' && chatHistory.length > 0) {
                    const lastUserMessage = [...chatHistory].reverse().find(m => m.role === 'user');
                    if (lastUserMessage) {
                      startChatConversation(lastUserMessage.content, chatHistory);
                    }
                  } else {
                    handleSearch(searchQuery || identifiedProductName || '', true);
                  }
                }} 
                onReset={handleReset} 
              />
            </div>
          )}
        </div>
        
        {appMode !== 'results' && appMode !== 'clarification_needed' && appMode !== 'category_results' && (
          <div className="sticky bottom-0 mt-auto w-full z-20 pointer-events-none">
            <div className="max-w-3xl mx-auto px-4 pt-2 pb-4 pointer-events-auto">
              {appMode === 'chat' && !isChatLoading && suggestedReplies && suggestedReplies.length > 0 && (
                <SuggestedReplies 
                  suggestions={suggestedReplies}
                  onSelectReply={handleSuggestionClick}
                />
              )}
              <SearchBar 
                onSearch={() => {
                  if (appMode === 'chat') {
                    handleSendMessage(searchQuery);
                  } else {
                    handleSearch(searchQuery);
                  }
                }}
                isLoading={isChatLoading || appMode === 'loading'} 
                query={searchQuery}
                onQueryChange={setSearchQuery}
                mode={appMode === 'chat' ? 'chat' : 'search'}
              />
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default App;