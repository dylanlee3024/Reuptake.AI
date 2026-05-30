import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://export.arxiv.org/api/query";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  const max = options?.maxResults ?? 20;
  // Focus on quantitative biology category
  const url = `${BASE}?search_query=all:${encodeURIComponent(query)}+AND+cat:q-bio*&max_results=${max}&sortBy=relevance`;
  const res = await fetch(url);
  const xmlText = await res.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");
  const entries = doc.querySelectorAll("entry");

  return Array.from(entries).map((entry) => {
    const id = entry.querySelector("id")?.textContent ?? "";
    const arxivId = id.split("/abs/").pop() ?? id;
    const title = (entry.querySelector("title")?.textContent ?? "").replace(/\s+/g, " ").trim();
    const abstract = (entry.querySelector("summary")?.textContent ?? "").replace(/\s+/g, " ").trim();
    const published = entry.querySelector("published")?.textContent ?? "";
    const dateStr = published.split("T")[0];

    const authorNodes = entry.querySelectorAll("author name");
    const authors = Array.from(authorNodes).map((n) => n.textContent ?? "");

    const doiNode = Array.from(entry.querySelectorAll("link")).find(
      (l) => l.getAttribute("title") === "doi"
    );
    const doi = doiNode?.getAttribute("href")?.replace("http://dx.doi.org/", "") ?? "";

    return {
      id: `arxiv-${arxivId}`,
      title,
      authors,
      journal: "arXiv",
      date: dateStr,
      doi,
      abstract,
      peerReviewed: false,
      url: id,
      source: "arxiv" as const,
      sourceId: arxivId,
      isPreprint: true,
      isClinicalTrial: false,
      publicationDate: dateStr,
    };
  });
}

export const arxivAdapter: ApiAdapter = { search, sourceName: "arxiv", label: "arXiv" };
