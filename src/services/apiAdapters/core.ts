import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

// CORE API requires an API key. This adapter will gracefully return empty results
// until a key is configured in Settings.
async function search(_query: string, _options?: SearchOptions): Promise<UnifiedArticle[]> {
  // CORE API requires API key - returns empty until configured
  // Also likely blocked by CORS in browser
  return [];
}

export const coreAdapter: ApiAdapter = { search, sourceName: "core", label: "CORE" };
