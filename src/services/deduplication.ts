import type { UnifiedArticle, SourceName } from "./types";

// Source priority for metadata merging (higher = preferred)
const SOURCE_PRIORITY: Record<SourceName, number> = {
  pubmed: 100,
  europepmc: 90,
  crossref: 80,
  openalex: 70,
  plos: 60,
  clinicaltrials: 50,
  medrxiv: 40,
  arxiv: 30,
  unpaywall: 20,
  core: 10,
  biorxiv: 35,
  custom: 0,
  sciencedirect: 75,
  semanticscholar: 85,
};

function normalizeDoi(doi: string): string {
  return doi.toLowerCase().replace(/^https?:\/\/doi\.org\//, "").trim();
}

function titleSimilarity(a: string, b: string): number {
  const na = a.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const nb = b.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  if (na === nb) return 1;
  if (!na || !nb) return 0;

  const wordsA = new Set(na.split(/\s+/));
  const wordsB = new Set(nb.split(/\s+/));
  const intersection = [...wordsA].filter((w) => wordsB.has(w)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  return union === 0 ? 0 : intersection / union;
}

function mergeArticles(existing: UnifiedArticle, incoming: UnifiedArticle): UnifiedArticle {
  const existingPriority = SOURCE_PRIORITY[existing.source] ?? 0;
  const incomingPriority = SOURCE_PRIORITY[incoming.source] ?? 0;
  const base = existingPriority >= incomingPriority ? existing : incoming;
  const other = existingPriority >= incomingPriority ? incoming : existing;

  return {
    ...base,
    // Take the better abstract
    abstract: base.abstract || other.abstract,
    // Merge open access URLs
    openAccessUrl: base.openAccessUrl || other.openAccessUrl,
    // Take highest citation count
    citationCount:
      base.citationCount != null && other.citationCount != null
        ? Math.max(base.citationCount, other.citationCount)
        : base.citationCount ?? other.citationCount,
    // Merge concepts
    concepts: [...new Set([...(base.concepts ?? []), ...(other.concepts ?? [])])].slice(0, 10),
    // Preserve clinical trial info
    isClinicalTrial: base.isClinicalTrial || other.isClinicalTrial,
    trialPhase: base.trialPhase || other.trialPhase,
    trialStatus: base.trialStatus || other.trialStatus,
  };
}

export function deduplicateArticles(articles: UnifiedArticle[]): UnifiedArticle[] {
  const doiMap = new Map<string, UnifiedArticle>();
  const noDoi: UnifiedArticle[] = [];

  for (const article of articles) {
    const doi = normalizeDoi(article.doi);
    if (doi) {
      const existing = doiMap.get(doi);
      if (existing) {
        doiMap.set(doi, mergeArticles(existing, article));
      } else {
        doiMap.set(doi, article);
      }
    } else {
      noDoi.push(article);
    }
  }

  // Try to match no-DOI articles by title similarity
  const merged = [...doiMap.values()];
  for (const article of noDoi) {
    let matched = false;
    for (let i = 0; i < merged.length; i++) {
      if (titleSimilarity(article.title, merged[i].title) > 0.85) {
        merged[i] = mergeArticles(merged[i], article);
        matched = true;
        break;
      }
    }
    if (!matched) {
      merged.push(article);
    }
  }

  return merged;
}
