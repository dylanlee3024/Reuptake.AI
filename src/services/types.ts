export type SourceName =
  | "pubmed"
  | "europepmc"
  | "plos"
  | "medrxiv"
  | "arxiv"
  | "clinicaltrials"
  | "crossref"
  | "openalex"
  | "unpaywall"
  | "core"
  | "sciencedirect"
  | "semanticscholar"
  | "biorxiv"
  | "custom";

export interface SearchOptions {
  maxResults?: number;
}

export interface UnifiedArticle {
  id: string;
  title: string;
  authors: string[];
  journal: string;
  date: string;
  doi: string;
  abstract: string;
  peerReviewed: boolean;
  url: string;
  source: SourceName;
  sourceId: string;
  citationCount?: number;
  openAccessUrl?: string;
  isPreprint: boolean;
  isClinicalTrial: boolean;
  trialPhase?: string;
  trialStatus?: string;
  concepts?: string[];
  publicationDate: string; // ISO date string for timeline
}

export interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMsg[];
  searchResults: UnifiedArticle[];
  searchQuery: string;
  pinned: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createdAt?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updatedAt?: any;
}

export type SourceStatus = "idle" | "loading" | "success" | "error";

export interface SourceResult {
  source: SourceName;
  status: SourceStatus;
  count: number;
  error?: string;
}

export interface ApiAdapter {
  search: (query: string, options?: SearchOptions) => Promise<UnifiedArticle[]>;
  sourceName: SourceName;
  label: string;
}

export interface Collection {
  id: string;
  name: string;
  articleIds: string[];
  color: string;
  chatHistory?: ChatMsg[];
  creator?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createdAt?: any; // Firestore timestamp
}

export interface ResearchThread {
  id: string;
  topic: string;
  date: string;
  articleCount: number;
  preview: string;
  institution: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createdAt?: any;
}

export interface User {
  id: string;
  email: string | null;
  displayName: string | null;
  initials: string;
  photoURL?: string | null;
}
