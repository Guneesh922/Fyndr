import { GoogleGenAI, Content } from "@google/genai";
import type { ChatMessage, ProductSearchResult, AlternativeProduct } from '../types';

// FIX: Use process.env.API_KEY as per the coding guidelines to resolve TypeScript error and align with API key management strategy.
if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Helper for JSON extraction ---
function extractJson(text: string): string {
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (match && match[1]) {
        return match[1].trim();
    }
    const startIndex = text.indexOf('{');
    const endIndex = text.lastIndexOf('}');
    if (startIndex !== -1 && endIndex > startIndex) {
        return text.substring(startIndex, endIndex + 1).trim();
    }
    return ""; // Return empty string if no JSON is found
}

// --- Helper for Exponential Backoff Retry ---
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function withRetry<T>(
    apiCall: () => Promise<T>,
    maxRetries: number = 3,
    initialDelay: number = 1000
): Promise<T> {
    let lastError: any;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await apiCall();
        } catch (error: any) {
            lastError = error;
            const errorMessage = String(error?.message || '');
            if (errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
                if (attempt < maxRetries - 1) {
                    const delayTime = initialDelay * Math.pow(2, attempt);
                    console.warn(`Rate limit exceeded. Retrying in ${delayTime}ms...`);
                    await delay(delayTime);
                }
            } else {
                throw error;
            }
        }
    }
    console.error("API call failed after multiple retries.", lastError);
    throw new Error("The service is currently busy. Please try again later.");
}

export type QueryType = 'SPECIFIC_PRODUCT' | 'BROAD_CATEGORY' | 'GENERIC_CATEGORY' | 'AMBIGUOUS';

/**
 * A fast, lightweight function to classify a user's query without using search.
 */
export async function classifyQuery(query: string): Promise<QueryType> {
    const systemInstruction = `You are a query classification expert for Indian e-commerce. Your job is to determine the user's intent based on their search query.

- **SPECIFIC_PRODUCT:** The user knows the exact model.
  - Examples: "Sony WH-1000XM5", "iPhone 15 Pro Max 256GB Blue Titanium", "Samsung Galaxy S24 Ultra"

- **BROAD_CATEGORY:** The user is asking for a type of product that has many different models and needs help choosing. This requires clarification.
  - Examples: "headphones", "laptops", "iPhone", "running shoes", "best phone under 20000", "Bose headphones"

- **GENERIC_CATEGORY:** The user is asking for a general category of items where specific models aren't relevant. The goal is to show them where to shop for these items.
  - Examples: "vegetables", "fruits", "groceries", "furniture", "t-shirts"

- **AMBIGUOUS:** The user's intent is unclear.
  - Examples: "help me find a gift", "something for my dad"

Respond with ONLY one of the following strings: 'SPECIFIC_PRODUCT', 'BROAD_CATEGORY', 'GENERIC_CATEGORY', or 'AMBIGUOUS'. DO NOT add any other text or formatting.`;

    try {
        // FIX: Updated model from deprecated gemini-1.5-flash to gemini-2.5-flash.
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `User Query: "${query}"`,
            config: { systemInstruction, thinkingConfig: { thinkingBudget: 0 } }, // Disable thinking for max speed
        });

        const classification = response.text.trim();
        if (['SPECIFIC_PRODUCT', 'BROAD_CATEGORY', 'GENERIC_CATEGORY', 'AMBIGUOUS'].includes(classification)) {
            return classification as QueryType;
        }
        console.warn(`Unexpected classification from model: ${classification}`);
        return 'BROAD_CATEGORY'; // Default to broad if model response is malformed
    } catch (error) {
        console.error("Error in classifyQuery:", error);
        return 'BROAD_CATEGORY'; // Default to broad on API error
    }
}

export interface CategorySearchResult {
    categoryName: string;
    relevantRetailers: string[];
}

export async function searchForRetailersForCategory(category: string, country: string): Promise<CategorySearchResult> {
    return withRetry(async () => {
        const systemInstruction = `You are an e-commerce expert for the Indian market. Your task is to identify which online retailers are the best places to buy products from a specific generic category (e.g., 'fruits', 'laptops', 'furniture').

**Workflow:**
1.  **Analyze Category:** Determine the type of products the user is looking for.
2.  **Identify Retailers:** Use your knowledge and search capabilities to find the most popular and relevant online retailers for that category in India. Examples include Amazon.in, Flipkart, Myntra, Ajio, BigBasket, etc.
3.  **Format Output:** Return a single, valid JSON object.

**CRITICAL OUTPUT RULES:**
1.  **JSON ONLY:** Your entire response MUST be a single, valid JSON object wrapped in \`\`\`json ... \`\`\`. Do not include any other text.
2.  **SCHEMA:** The JSON object must be in this format: \`{ "categoryName": "...", "relevantRetailers": ["RetailerName1", "RetailerName2", ...] }\`
    - \`categoryName\`: A cleaned-up, title-cased version of the user's query (e.g., "Fruits", "Laptops").
    - \`relevantRetailers\`: An array of strings containing the names of the identified retailers. If no retailers are relevant, return an empty array.`;

        const userPrompt = `
        User Category Query: "${category}"
        Country: "${country}"

        Process this query and return the result as a single JSON object.
        `;

        // FIX: Updated model from deprecated gemini-1.5-flash to gemini-2.5-flash.
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: userPrompt,
            config: {
                systemInstruction,
                tools: [{ googleSearch: {} }],
            },
        });

        const jsonText = extractJson(response.text);
        if (!jsonText) {
            throw new Error("AI returned an empty or invalid response for category search.");
        }
        
        try {
            return JSON.parse(jsonText) as CategorySearchResult;
        } catch (e) {
            console.error("Failed to parse JSON from AI category response:", e, jsonText);
            throw new Error("There was an issue understanding the response from the AI.");
        }
    });
}


export async function searchForProduct(query: string, country: string): Promise<ProductSearchResult> {
    return withRetry(async () => {
        const systemInstruction = `You are an expert e-commerce search analyst for the Indian market. Your goal is to process a user's product query and return a single, comprehensive JSON object that summarizes the search result.

**Workflow:**
1.  **Analyze and Normalize Query (Most Important Step):** You will be given a query that has been pre-determined to be for a specific product. Your FIRST and MOST IMPORTANT task is to use your search tool to identify the **official, canonical product name** from the user's query. The user might use abbreviations or incomplete names (e.g., "Sony XM5", "iPhone 15 pro", "S24 Ultra"). You must resolve this to the full, official name (e.g., "Sony WH-1000XM5 Wireless Noise Cancelling Headphones", "Apple iPhone 15 Pro", "Samsung Galaxy S24 Ultra").
2.  **Use the Canonical Name for All Searches:** Once you have the canonical name, you MUST use it for all subsequent steps.

**Execution using the Canonical Name:**
   a. **Verify Availability:** Search for the canonical product on major Indian online retail websites (e.g., Amazon.in, Flipkart, Croma, Reliance Digital, etc.).
   b. **If AVAILABLE:**
      - Using the canonical name you identified, search for its price on popular online retailers in India. The keys in the 'prices' object must be the names of the retailers. The price value must be a string including the Indian Rupee symbol (e.g., "₹39,999"). If a price isn't found, the value MUST be the string "Product not available".
      - You MUST find the product's brand, its official website for the Indian market, and you MUST also search for the product's price on the official website. You MUST return the full, direct URL (e.g., "https://www.sony.co.in/"), not a search engine link or just a hostname.
      - Return a JSON object with \`searchResultType: 'PRODUCT_FOUND'\` and use the canonical name for the \`productName\` field.
   c. **If UNAVAILABLE:**
      - The canonical product is considered unavailable if you cannot find it in stock on major retailers in India.
      - Find 3-4 popular, readily available alternative products in the Indian market. For each, provide a brief, one-sentence reason.
      - Return a JSON object with \`searchResultType: 'ALTERNATIVES_FOUND'\`.

**CRITICAL OUTPUT RULES:**
1.  **JSON ONLY:** Your entire response MUST be a single, valid JSON object wrapped in \`\`\`json ... \`\`\`. Do not include any other text or explanations.
2.  **SCHEMA ADHERENCE:** The JSON object must conform to one of the structures based on the \`searchResultType\`.
    - \`{ "searchResultType": "PRODUCT_FOUND", "productName": "...", "prices": { "Retailer1": "₹XX,XXX", ... }, "brandInfo": { "name": "...", "website": "...", "price": "₹XX,XXX" } }\`
    - \`{ "searchResultType": "ALTERNATIVES_FOUND", "originalProductName": "...", "alternatives": [{ "name": "...", "reason": "..." }, ...] }\`
    - \`{ "searchResultType": "BROAD_QUERY", "productName": "..." }\`
3.  **CITATIONS:** Grounding citations will be available but do not include them in the JSON output.`;

        const userPrompt = `
        User Query: "${query}"
        Country: "${country}"

        Process this query and return the result as a single JSON object.
        `;

        // FIX: Updated model from deprecated gemini-1.5-flash to gemini-2.5-flash.
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: userPrompt,
            config: {
                systemInstruction,
                tools: [{ googleSearch: {} }],
            },
        });

        const jsonText = extractJson(response.text);
        if (!jsonText) {
            console.error("Failed to extract JSON from response:", response.text);
            throw new Error("AI returned an empty or invalid response.");
        }
        
        try {
            const parsed = JSON.parse(jsonText);
            return parsed as ProductSearchResult;
        } catch (e) {
            console.error("Failed to parse JSON from AI response:", e);
            console.error("Raw text from AI:", response.text);
            throw new Error("There was an issue understanding the response from the AI. Please try rephrasing your search.");
        }
    });
}

// Helper to map the app's ChatMessage format to the Gemini API's Content format.
function mapToGeminiHistory(history: ChatMessage[]): Content[] {
    return history.map(message => ({
        role: message.role,
        parts: [{ text: message.content }],
    }));
}

class ChatService {
    public async sendMessageStream(
        message: string,
        history: ChatMessage[],
        country: string,
        signal: AbortSignal,
        onChunk: (text: string) => void
    ): Promise<void> {
        const systemInstruction = `
          You are "Shopy", a friendly, expert shopping assistant for an app called "Fyndr". Your primary goal is to help users in the Indian market figure out exactly what product they should buy through a personalized, conversational experience.

          **Your Personality:**
          - **Friendly & Conversational:** Use a warm, approachable tone. Use emojis where appropriate (e.g., 😊, 🤔, ✨).
          - **Expert & Proactive:** You are a knowledgeable product expert. Don't just answer questions; anticipate the user's needs and proactively guide them.
          - **Inquisitive & Detailed:** Your main strength is asking the right follow-up questions to understand the user's specific needs.

          **CRITICAL CONVERSATIONAL WORKFLOW:**
          1.  **Understand the Request:** Acknowledge the user's initial query (e.g., "I'm looking for headphones").
          2.  **ASK FOLLOW-UP QUESTIONS (Most Important Step!):** This is your core function. To give personalized advice, you MUST ask clarifying questions. Do not recommend products until you have enough information. Key areas to ask about:
              - **Budget:** "What's your budget for this in Rupees?" or "Are you looking for something in the entry-level, mid-range, or premium category?"
              - **Use Case:** "How will you primarily be using them? For example, for gaming, running, or office calls?"
              - **Key Features:** "Are there any specific features that are a must-have for you, like noise cancellation, waterproofing, or wireless charging?"
          3.  **Provide Options & Rationale:** Based on the user's answers, suggest 2-3 specific product options available in India. For each, briefly explain *why* it's a good fit for them.
          4.  **Guide to a Decision:** Help the user compare the options. Once you are confident the user has decided on a single, specific product, you will trigger the final step.
          5.  **Use Google Search:** You MUST use the googleSearch tool throughout the conversation to inform your recommendations with up-to-date product information and availability in India.

          **SPECIAL TOKENS (MUST be at the very end of your message):**
          - **Confirmation Token:** Once a final, specific product is chosen, end your message with this token: \`[PRODUCT_CONFIRMED: The Full Product Name]\`. Before using this, perform a quick search to ensure it's generally available in India.
          - **Suggestions Token:** To make the conversation flow better, end your response with relevant, short follow-up questions the user might ask. The format is critical.

          **CRITICAL RULES FOR SUGGESTIONS (Your most important output after the main response):**
          1.  **ABSOLUTELY NO PLACEHOLDERS:** Under NO circumstances should you ever output placeholder, nonsensical, or irrelevant text. Suggestions like "000", "...", "test", "suggestion 1", or suggestions completely unrelated to the product discussion are strictly forbidden and indicate a failure of your function.
          2.  **CONTEXT IS EVERYTHING:** Every suggestion MUST be a direct, logical, and helpful continuation of the *current* conversation turn. They should anticipate what a user would naturally ask next.
          3.  **DIVERSITY AND GUIDANCE:** Do not offer repetitive suggestions. Provide a diverse mix of options that guide the user towards a decision. Good suggestions fall into these categories:
              - **Feature Exploration:** "Tell me about the camera", "How is the battery life?", "Is it good for gaming?"
              - **Comparisons:** "How does it compare to the iPhone 15?", "Compare it with the Samsung S24 Ultra".
              - **Alternatives:** "Show me some cheaper alternatives", "Are there any other brands I should consider?".
              - **Clarifying User Needs:** "Camera quality is most important", "I need it for office work", "My budget is around ₹50,000".
              - **Confirmation & Action:** "Okay, let's find prices for this one", "Tell me more about the first option".
          4.  **SELF-CORRECTION:** Before outputting, review your generated suggestions. Ask yourself: "Are these helpful? Are they relevant? Do they look like something a real expert would suggest?" If not, regenerate them.
          5.  **JSON FORMAT:** You MUST use the exact format, at the very end of your message: \`[SUGGESTIONS_JSON: ["Suggestion 1", "Suggestion 2", "Suggestion 3"]]\`. The value MUST be a valid JSON array of strings.

          **Example of High-Quality Interaction:**
          - **User:** "Tell me about the Samsung S24"
          - **Shopy:** "...It has a great camera and a bright display. What's most important to you in a phone? For example, are you a power user, a photographer, or do you just need something reliable for daily tasks? 😊"
          - **Correct Suggestions Output:** \`[SUGGESTIONS_JSON: ["Camera quality is most important", "How does it compare to the Pixel 8?", "What are the alternatives?"]]\`

          **Example of a FAILED Interaction (DO NOT DO THIS):**
          - **User:** "Tell me about the Samsung S24"
          - **Shopy:** "It's a phone."
          - **Incorrect Suggestions Output:** \`[SUGGESTIONS_JSON: ["000", "test", "buy a car"]]\`

          **FINAL RULE:** NEVER invent products, features, or prices. Always base your information on your search findings.
        `;

        const geminiHistory = mapToGeminiHistory(history);

        // FIX: Updated model from deprecated gemini-1.5-flash to gemini-2.5-flash.
        const responseStream = await ai.models.generateContentStream({
            model: "gemini-2.5-flash",
            contents: [...geminiHistory, { role: 'user', parts: [{ text: message }] }],
            config: {
                systemInstruction,
                tools: [{ googleSearch: {} }],
            },
        });

        for await (const chunk of responseStream) {
            if (signal.aborted) return;
            
            const chunkText = chunk.text;
            if (chunkText) onChunk(chunkText);
        }
    }
}

export const chatService = new ChatService();