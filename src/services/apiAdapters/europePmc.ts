import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://www.ebi.ac.uk/europepmc/webservices/rest";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  const max = options?.maxResults ?? 20;
  const url = `${BASE}/search?query=${encodeURIComponent(query)}&format=json&pageSize=${max}&resultType=core`;
  const res = await fetch(url);
  const data = await res.json();
  const results = data.resultList?.result ?? [];

  return results.map((r: any) => ({
    id: `europepmc-${r.id}`,
    title: r.title ?? "",
    authors: (r.authorString ?? "").split(", ").filter(Boolean),
    journal: r.journalTitle ?? "",
    date: r.firstPublicationDate ?? "",
    doi: r.doi ?? "",
    abstract: r.abstractText ?? "",
    peerReviewed: r.isOpenAccess !== "N",
    url: r.doi ? `https://doi.org/${r.doi}` : `https://europepmc.org/article/${r.source}/${r.id}`,
    source: "europepmc" as const,
    sourceId: r.id ?? "",
    isPreprint: false,
    isClinicalTrial: false,
    publicationDate: r.firstPublicationDate ?? "",
    citationCount: r.citedByCount ?? undefined,
  }));
}

export const europePmcAdapter: ApiAdapter = { search, sourceName: "europepmc", label: "Europe PMC" };
