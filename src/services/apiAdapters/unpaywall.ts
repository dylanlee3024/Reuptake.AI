import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

// Unpaywall requires a DOI, not general search. This adapter is a no-op for general queries.
// It's used by the deduplication engine to enrich results with OA URLs.
async function search(_query: string, _options?: SearchOptions): Promise<UnifiedArticle[]> {
  // Unpaywall doesn't support text search, only DOI lookup
  return [];
}

export async function lookupDoi(doi: string): Promise<{ openAccessUrl?: string } | null> {
  if (!doi) return null;
  try {
    const url = `https://api.unpaywall.org/v2/${encodeURIComponent(doi)}?email=reuptakeai@example.com`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      openAccessUrl: data.best_oa_location?.url ?? data.best_oa_location?.url_for_pdf ?? undefined,
    };
  } catch {
    return null;
  }
}

export const unpaywallAdapter: ApiAdapter = { search, sourceName: "unpaywall", label: "Unpaywall" };
