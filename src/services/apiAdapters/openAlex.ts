import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://api.openalex.org/works";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  const max = options?.maxResults ?? 20;
  const url = `${BASE}?search=${encodeURIComponent(query)}&per_page=${max}&mailto=reuptakeai@example.com`;
  const res = await fetch(url);
  const data = await res.json();
  const results = data.results ?? [];

  return results.map((w: any) => {
    const doi = (w.doi ?? "").replace("https://doi.org/", "");
    const title = w.title ?? "";
    const authors = (w.authorships ?? []).map(
      (a: any) => a.author?.display_name ?? ""
    ).filter(Boolean);
    const journal = w.primary_location?.source?.display_name ?? "";
    const dateStr = w.publication_date ?? "";
    const concepts = (w.concepts ?? [])
      .slice(0, 5)
      .map((c: any) => c.display_name)
      .filter(Boolean);

    return {
      id: `openalex-${w.id?.split("/").pop() ?? ""}`,
      title,
      authors,
      journal,
      date: dateStr,
      doi,
      abstract: w.abstract_inverted_index ? reconstructAbstract(w.abstract_inverted_index) : "",
      peerReviewed: w.type === "journal-article",
      url: doi ? `https://doi.org/${doi}` : (w.id ?? ""),
      source: "openalex" as const,
      sourceId: w.id ?? "",
      citationCount: w.cited_by_count ?? undefined,
      isPreprint: w.type === "preprint",
      isClinicalTrial: false,
      publicationDate: dateStr,
      concepts,
      openAccessUrl: w.open_access?.oa_url ?? undefined,
    };
  });
}

function reconstructAbstract(invertedIndex: Record<string, number[]>): string {
  if (!invertedIndex) return "";
  const words: [number, string][] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      words.push([pos, word]);
    }
  }
  words.sort((a, b) => a[0] - b[0]);
  return words.map((w) => w[1]).join(" ");
}

export const openAlexAdapter: ApiAdapter = { search, sourceName: "openalex", label: "OpenAlex" };
