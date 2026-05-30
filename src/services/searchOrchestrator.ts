import type { UnifiedArticle, SourceName, SourceResult, SearchOptions } from "./types";
import { deduplicateArticles } from "./deduplication";
import { apiClient } from "./apiClient";

// Map of source names for compatibility with existing UI
const sourceLabels: Record<string, string> = {
  pubmed: "PubMed",
  europepmc: "Europe PMC",
  plos: "PLOS",
  medrxiv: "medRxiv",
  biorxiv: "bioRxiv",
  arxiv: "arXiv",
  clinicaltrials: "ClinicalTrials.gov",
  crossref: "Crossref",
  openalex: "OpenAlex",
  unpaywall: "Unpaywall",
  core: "CORE",
  sciencedirect: "ScienceDirect",
  semanticscholar: "Semantic Scholar",
};

export type StatusCallback = (source: SourceName, status: SourceResult) => void;

export async function orchestrateSearch(
  query: string,
  onSourceUpdate: StatusCallback,
  options?: SearchOptions
): Promise<UnifiedArticle[]> {
  // Set all known sources to loading
  const knownSources = Object.keys(sourceLabels) as SourceName[];
  for (const source of knownSources) {
    onSourceUpdate(source, { source, status: "loading", count: 0 });
  }

  try {
    // Call backend API proxy instead of direct client-side calls
    const response = await apiClient.searchArticles(query, undefined, options?.maxResults);

    // Update source statuses based on backend response
    for (const [source, status] of Object.entries(response.sourceStatuses)) {
      onSourceUpdate(source as SourceName, {
        source: source as SourceName,
        status: status.status === 'success' ? 'success' : status.status === 'error' ? 'error' : 'idle',
        count: status.count,
        error: status.error,
      });
    }

    // Set any sources not in response to idle (not queried)
    for (const source of knownSources) {
      if (!response.sourceStatuses[source]) {
        onSourceUpdate(source, { source, status: "idle", count: 0 });
      }
    }

    // De-duplicate and rank
    const deduplicated = deduplicateArticles(response.articles);

    // Sort: peer-reviewed first, then by date descending
    deduplicated.sort((a, b) => {
      if (a.peerReviewed !== b.peerReviewed) return a.peerReviewed ? -1 : 1;
      return (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "");
    });

    return deduplicated;
  } catch (error) {
    console.error('Search orchestration error:', error);

    // Mark all sources as error
    for (const source of knownSources) {
      onSourceUpdate(source, {
        source,
        status: "error",
        count: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }

    return [];
  }
}

export function getAdapterLabels(): Record<SourceName, string> {
  return sourceLabels as Record<SourceName, string>;
}

