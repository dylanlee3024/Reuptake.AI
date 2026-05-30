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
    source: string;
    sourceId: string;
    citationCount?: number;
    openAccessUrl?: string;
    isPreprint: boolean;
    isClinicalTrial: boolean;
    trialPhase?: string;
    trialStatus?: string;
    concepts?: string[];
    publicationDate: string;
}

export interface SearchOptions {
    maxResults?: number;
}

export interface ApiAdapter {
    search: (query: string, options?: SearchOptions) => Promise<UnifiedArticle[]>;
    sourceName: string;
    requiresApiKey: boolean;
}
