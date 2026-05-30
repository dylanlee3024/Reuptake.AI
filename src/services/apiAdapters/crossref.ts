import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://api.crossref.org/works";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  const max = options?.maxResults ?? 20;
  const url = `${BASE}?query=${encodeURIComponent(query)}&rows=${max}&mailto=reuptakeai@example.com`;
  const res = await fetch(url);
  const data = await res.json();
  const items = data.message?.items ?? [];

  return items.map((item: any) => {
    const doi = item.DOI ?? "";
    const title = (item.title ?? [""])[0];
    const authors = (item.author ?? []).map((a: any) =>
      `${a.family ?? ""} ${(a.given ?? "")[0] ?? ""}`.trim()
    );
    const journal = (item["container-title"] ?? [""])[0];
    const dateParts = item.published?.["date-parts"]?.[0] ?? [];
    const dateStr = dateParts.length >= 3
      ? `${dateParts[0]}-${String(dateParts[1]).padStart(2, "0")}-${String(dateParts[2]).padStart(2, "0")}`
      : dateParts.length >= 1
        ? `${dateParts[0]}-01-01`
        : "";

    return {
      id: `crossref-${doi}`,
      title,
      authors,
      journal,
      date: dateStr,
      doi,
      abstract: (item.abstract ?? "").replace(/<[^>]*>/g, ""),
      peerReviewed: item.type === "journal-article",
      url: `https://doi.org/${doi}`,
      source: "crossref" as const,
      sourceId: doi,
      citationCount: item["is-referenced-by-count"] ?? undefined,
      isPreprint: item.type === "posted-content",
      isClinicalTrial: false,
      publicationDate: dateStr,
    };
  });
}

export const crossrefAdapter: ApiAdapter = { search, sourceName: "crossref", label: "Crossref" };
