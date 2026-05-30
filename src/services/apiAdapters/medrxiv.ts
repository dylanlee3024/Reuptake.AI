import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://api.medrxiv.org/details/medrxiv";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  // medRxiv API uses date range, so we search the last 2 years
  const end = new Date().toISOString().split("T")[0];
  const start = new Date(Date.now() - 730 * 86400000).toISOString().split("T")[0];
  const max = options?.maxResults ?? 20;
  const url = `${BASE}/${start}/${end}/0/json`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const articles = (data.collection ?? []) as any[];

    // Client-side filter by query
    const q = query.toLowerCase();
    const filtered = articles
      .filter((a: any) => 
        (a.title ?? "").toLowerCase().includes(q) || 
        (a.abstract ?? "").toLowerCase().includes(q)
      )
      .slice(0, max);

    return filtered.map((a: any) => ({
      id: `medrxiv-${a.rel_doi ?? a.doi}`,
      title: a.rel_title ?? a.title ?? "",
      authors: (a.rel_authors ?? []).map((au: any) => 
        au.author_name ?? `${au.author_last ?? ""} ${au.author_first ?? ""}`.trim()
      ),
      journal: "medRxiv",
      date: a.rel_date ?? a.date ?? "",
      doi: a.rel_doi ?? a.doi ?? "",
      abstract: a.rel_abs ?? a.abstract ?? "",
      peerReviewed: false,
      url: `https://doi.org/${a.rel_doi ?? a.doi ?? ""}`,
      source: "medrxiv" as const,
      sourceId: a.rel_doi ?? a.doi ?? "",
      isPreprint: true,
      isClinicalTrial: false,
      publicationDate: a.rel_date ?? a.date ?? "",
    }));
  } catch {
    return [];
  }
}

export const medrxivAdapter: ApiAdapter = { search, sourceName: "medrxiv", label: "medRxiv" };
