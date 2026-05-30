import type { UnifiedArticle } from "./types";

const BASE = "https://api.semanticscholar.org/graph/v1";

export interface RelatedPaper {
  paperId: string;
  title: string;
  authors: { name: string }[];
  venue: string;
  year: number;
  citationCount: number;
  externalIds?: { DOI?: string };
  url: string;
  abstract?: string;
}

/**
 * Fetch related works for a given article title or DOI.
 * Uses Semantic Scholar's paper search + recommendations endpoint.
 */
export async function fetchRelatedWorks(
  titleOrDoi: string,
  limit = 3
): Promise<UnifiedArticle[]> {
  try {
    // First find the paper by title search
    const searchUrl = `${BASE}/paper/search?query=${encodeURIComponent(titleOrDoi)}&limit=1&fields=paperId,title`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) return [];
    const searchData = await searchRes.json();
    const paperId = searchData.data?.[0]?.paperId;
    if (!paperId) return [];

    // Fetch recommendations based on this paper
    const recUrl = `https://api.semanticscholar.org/recommendations/v1/papers/forpaper/${paperId}?limit=${limit}&fields=paperId,title,authors,venue,year,citationCount,externalIds,url,abstract`;
    const recRes = await fetch(recUrl);
    if (!recRes.ok) return [];
    const recData = await recRes.json();
    const papers: RelatedPaper[] = recData.recommendedPapers ?? [];

    return papers.map((p) => ({
      id: `semscholar-${p.paperId}`,
      title: p.title ?? "",
      authors: (p.authors ?? []).map((a) => a.name),
      journal: p.venue || "Semantic Scholar",
      date: p.year ? `${p.year}-01-01` : "",
      doi: p.externalIds?.DOI ?? "",
      abstract: p.abstract ?? "",
      peerReviewed: !!p.venue,
      url: p.externalIds?.DOI
        ? `https://doi.org/${p.externalIds.DOI}`
        : `https://www.semanticscholar.org/paper/${p.paperId}`,
      source: "openalex" as const, // closest match in our source types
      sourceId: p.paperId,
      citationCount: p.citationCount ?? undefined,
      isPreprint: false,
      isClinicalTrial: false,
      publicationDate: p.year ? `${p.year}-01-01` : "",
    }));
  } catch {
    return [];
  }
}
