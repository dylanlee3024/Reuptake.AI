import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  const max = options?.maxResults ?? 20;
  const searchUrl = `${BASE}/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmax=${max}&retmode=json`;
  const searchRes = await fetch(searchUrl);
  const searchData = await searchRes.json();
  const ids: string[] = searchData.esearchresult?.idlist ?? [];
  if (!ids.length) return [];

  const fetchUrl = `${BASE}/efetch.fcgi?db=pubmed&id=${ids.join(",")}&retmode=xml`;
  const fetchRes = await fetch(fetchUrl);
  const xmlText = await fetchRes.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "text/xml");
  const articles = doc.querySelectorAll("PubmedArticle");

  return Array.from(articles).map((art) => {
    const pmid = art.querySelector("PMID")?.textContent ?? "";
    const title = art.querySelector("ArticleTitle")?.textContent ?? "";
    const abstractText = art.querySelector("AbstractText")?.textContent ?? "";
    const journalTitle = art.querySelector("Journal Title")?.textContent ??
      art.querySelector("ISOAbbreviation")?.textContent ??
      art.querySelector("MedlineTA")?.textContent ?? "";

    const authorNodes = art.querySelectorAll("Author");
    const authors = Array.from(authorNodes).map((a) => {
      const last = a.querySelector("LastName")?.textContent ?? "";
      const initials = a.querySelector("Initials")?.textContent ?? "";
      return `${last} ${initials}`.trim();
    });

    const year = art.querySelector("PubDate Year")?.textContent ?? art.querySelector("Year")?.textContent ?? "";
    const month = art.querySelector("PubDate Month")?.textContent ?? "01";
    const day = art.querySelector("PubDate Day")?.textContent ?? "01";
    const monthNum = isNaN(Number(month)) ? monthToNum(month) : month.padStart(2, "0");
    const dateStr = `${year}-${monthNum}-${day.padStart(2, "0")}`;

    const doiNode = art.querySelector('ArticleId[IdType="doi"]');
    const doi = doiNode?.textContent ?? "";

    return {
      id: `pubmed-${pmid}`,
      title,
      authors,
      journal: journalTitle,
      date: dateStr,
      doi,
      abstract: abstractText,
      peerReviewed: true,
      url: doi ? `https://doi.org/${doi}` : `https://pubmed.ncbi.nlm.nih.gov/${pmid}`,
      source: "pubmed" as const,
      sourceId: pmid,
      isPreprint: false,
      isClinicalTrial: false,
      publicationDate: dateStr,
    };
  });
}

function monthToNum(m: string): string {
  const months: Record<string, string> = {
    Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
    Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
  };
  return months[m] ?? "01";
}

export const pubmedAdapter: ApiAdapter = { search, sourceName: "pubmed", label: "PubMed" };
