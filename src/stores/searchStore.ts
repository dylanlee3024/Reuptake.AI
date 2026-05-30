import { create } from "zustand";
import type { UnifiedArticle, SourceName, SourceResult } from "@/services/types";
import { orchestrateSearch } from "@/services/searchOrchestrator";

export type SortBy = "relevance" | "date" | "citations";

export interface SearchFilters {
  peerReviewedOnly: boolean;
  clinicalTrialsOnly: boolean;
  preprintsOnly: boolean;
  fullTextOnly: boolean;
  dateFrom: string;
  dateTo: string;
  sortBy: SortBy;
  selectedSources: string[];
}

interface TimelinePoint {
  year: string;
  count: number;
}


interface SearchState {
  query: string;
  topicTerms: string[];
  results: UnifiedArticle[];
  filteredResults: UnifiedArticle[];
  sourceStatuses: Record<SourceName, SourceResult>;
  filters: SearchFilters;
  isSearching: boolean;
  timelineData: TimelinePoint[];
  hasSearched: boolean;
  pendingPrompt: string | null;
  search: (query: string) => Promise<void>;
  setFilter: (key: keyof SearchFilters, value: any) => void;
  applyFilters: () => void;
  setPendingPrompt: (prompt: string | null) => void;
  addResults: (articles: UnifiedArticle[], newTopicTerms?: string[]) => void;
  restoreState: (query: string, results: UnifiedArticle[]) => void;
}

const defaultStatuses: Record<SourceName, SourceResult> = {
  pubmed: { source: "pubmed", status: "idle", count: 0 },
  europepmc: { source: "europepmc", status: "idle", count: 0 },
  plos: { source: "plos", status: "idle", count: 0 },
  medrxiv: { source: "medrxiv", status: "idle", count: 0 },
  arxiv: { source: "arxiv", status: "idle", count: 0 },
  clinicaltrials: { source: "clinicaltrials", status: "idle", count: 0 },
  crossref: { source: "crossref", status: "idle", count: 0 },
  openalex: { source: "openalex", status: "idle", count: 0 },
  unpaywall: { source: "unpaywall", status: "idle", count: 0 },
  core: { source: "core", status: "idle", count: 0 },
  sciencedirect: { source: "sciencedirect", status: "idle", count: 0 },
  semanticscholar: { source: "semanticscholar", status: "idle", count: 0 },
  biorxiv: { source: "biorxiv", status: "idle", count: 0 },
  custom: { source: "custom", status: "idle", count: 0 },
};

const defaultFilters: SearchFilters = {
  peerReviewedOnly: false,
  clinicalTrialsOnly: false,
  preprintsOnly: false,
  fullTextOnly: false,
  dateFrom: "",
  dateTo: "",
  sortBy: "relevance",
  selectedSources: [],
};

function computeTimeline(articles: UnifiedArticle[]): TimelinePoint[] {
  const yearCounts: Record<string, number> = {};
  for (const a of articles) {
    const year = (a.publicationDate ?? a.date ?? "").substring(0, 4);
    if (year && year.length === 4) {
      yearCounts[year] = (yearCounts[year] ?? 0) + 1;
    }
  }
  return Object.entries(yearCounts)
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year.localeCompare(b.year));
}

function applyFiltersToResults(
  results: UnifiedArticle[],
  filters: SearchFilters
): UnifiedArticle[] {
  let filtered = [...results];

  if (filters.peerReviewedOnly) {
    filtered = filtered.filter((a) => a.peerReviewed);
  }
  if (filters.clinicalTrialsOnly) {
    filtered = filtered.filter((a) => a.isClinicalTrial);
  }
  if (filters.preprintsOnly) {
    filtered = filtered.filter((a) => a.isPreprint);
  }
  if (filters.fullTextOnly) {
    filtered = filtered.filter((a) => !!a.openAccessUrl);
  }
  if (filters.dateFrom) {
    filtered = filtered.filter((a) => (a.publicationDate ?? "") >= filters.dateFrom);
  }
  if (filters.dateTo) {
    filtered = filtered.filter((a) => (a.publicationDate ?? "") <= filters.dateTo);
  }

  switch (filters.sortBy) {
    case "date":
      filtered.sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""));
      break;
    case "citations":
      filtered.sort((a, b) => (b.citationCount ?? 0) - (a.citationCount ?? 0));
      break;
    default:
      // relevance = keep original order (peer-reviewed first, then date)
      break;
  }

  if (filters.selectedSources && filters.selectedSources.length > 0) {
    filtered = filtered.filter((a) => filters.selectedSources.includes(a.source));
  }

  return filtered;
}

export const useSearchStore = create<SearchState>((set, get) => ({
  query: "",
  topicTerms: [],
  results: [],
  filteredResults: [],
  sourceStatuses: { ...defaultStatuses },
  filters: { ...defaultFilters },
  isSearching: false,
  timelineData: [],
  hasSearched: false,
  pendingPrompt: null,

  search: async (query: string) => {
    if (!query.trim()) return;
    set({
      query,
      topicTerms: [],  // Reset topic terms for new search (they'll be set by deepResearch)
      isSearching: true,
      hasSearched: true,
      sourceStatuses: { ...defaultStatuses },
      results: [],
      filteredResults: [],
      timelineData: [],
    });

    const results = await orchestrateSearch(query, (source, status) => {
      set((state) => ({
        sourceStatuses: { ...state.sourceStatuses, [source]: status },
      }));
    });

    const { filters } = get();
    const filteredResults = applyFiltersToResults(results, filters);
    set({
      results,
      filteredResults,
      isSearching: false,
      timelineData: computeTimeline(results),
    });
  },

  setFilter: (key, value) => {
    set((state) => {
      const newFilters = { ...state.filters, [key]: value };
      const filteredResults = applyFiltersToResults(state.results, newFilters);
      return { filters: newFilters, filteredResults };
    });
  },

  applyFilters: () => {
    const { results, filters } = get();
    set({ filteredResults: applyFiltersToResults(results, filters) });
  },

  setPendingPrompt: (prompt) => set({ pendingPrompt: prompt }),

  addResults: (newArticles: UnifiedArticle[], newTopicTerms?: string[]) => {
    set((state) => {
      const existingIds = new Set(state.results.map((a) => a.id));
      const uniqueNew = newArticles.filter((a) => !existingIds.has(a.id));

      // Deduplicate and append new topic terms
      let updatedTopicTerms = [...state.topicTerms];
      if (newTopicTerms && newTopicTerms.length > 0) {
        const existingTermsLower = new Set(updatedTopicTerms.map(t => t.toLowerCase()));
        for (const term of newTopicTerms) {
          if (!existingTermsLower.has(term.toLowerCase())) {
            updatedTopicTerms.push(term);
            existingTermsLower.add(term.toLowerCase());
          }
        }
      }

      if (uniqueNew.length === 0 && updatedTopicTerms.length === state.topicTerms.length) return state;

      const updatedResults = [...state.results, ...uniqueNew];
      const updatedFiltered = applyFiltersToResults(updatedResults, state.filters);
      const updatedTimeline = computeTimeline(updatedResults);

      return {
        results: updatedResults,
        filteredResults: updatedFiltered,
        timelineData: updatedTimeline,
        hasSearched: true,
        topicTerms: updatedTopicTerms,
      };
    });
  },

  restoreState: (query: string, results: UnifiedArticle[]) => {
    const { filters } = get();
    const filteredResults = applyFiltersToResults(results, filters);
    set({
      query,
      results,
      filteredResults,
      hasSearched: results.length > 0,
      timelineData: computeTimeline(results),
      isSearching: false,
    });
  },
}));
