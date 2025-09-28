
export interface RetailerSearchLink {
  retailerName: string;
  searchUrl: string;
  price: string;
}

export interface ChatMessage {
    role: 'user' | 'model';
    content: string;
}

export interface AlternativeProduct {
  name: string;
  reason: string;
}

export interface SearchFilters {
  price: {
    min: number | null;
    max: number | null;
  };
  brands: string[];
}


// --- New Consolidated Search Result Types ---

export interface ProductFoundResult {
  searchResultType: 'PRODUCT_FOUND';
  productName: string;
  prices: Record<string, string>;
  brandInfo?: {
    name: string;
    website?: string;
    price?: string;
  };
}

export interface AlternativesFoundResult {
  searchResultType: 'ALTERNATIVES_FOUND';
  originalProductName: string;
  alternatives: AlternativeProduct[];
}

export interface BroadQueryResult {
  searchResultType: 'BROAD_QUERY';
  productName: string;
}

export type ProductSearchResult = ProductFoundResult | AlternativesFoundResult | BroadQueryResult;
