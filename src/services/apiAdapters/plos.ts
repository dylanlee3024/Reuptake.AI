import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://api.plos.org/search";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  const max = options?.maxResults ?? 20;
  const url = `${BASE}?q=${encodeURIComponent(query)}&rows=${max}&wt=json&fl=id,title_display,author_display,journal,publication_date,article_type,abstract`;
  const res = await fetch(url);
  const data = await res.json();
  const docs = data.response?.docs ?? [];

  return docs.map((d: any) => {
    const doi = d.id ?? "";
    const pubDate = d.publication_date ? d.publication_date.split("T")[0] : "";
    return {
      id: `plos-${doi}`,
      title: d.title_display ?? "",
      authors: d.author_display ?? [],
      journal: d.journal ?? "PLOS",
      date: pubDate,
      doi,
      abstract: Array.isArray(d.abstract) ? d.abstract[0] : (d.abstract ?? ""),
      peerReviewed: true,
      url: `https://doi.org/${doi}`,
      source: "plos" as const,
      sourceId: doi,
      isPreprint: false,
      isClinicalTrial: false,
      publicationDate: pubDate,
    };
  });
}

export const plosAdapter: ApiAdapter = { search, sourceName: "plos", label: "PLOS" };
