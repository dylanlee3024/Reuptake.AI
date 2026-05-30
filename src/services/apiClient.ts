import type { UnifiedArticle } from './types';
import { chatWithGemini } from './geminiService';
import { deduplicateArticles } from './deduplication';
import { pubmedAdapter } from './apiAdapters/pubmed';
import { europePmcAdapter } from './apiAdapters/europePmc';
import { plosAdapter } from './apiAdapters/plos';
import { medrxivAdapter } from './apiAdapters/medrxiv';
import { arxivAdapter } from './apiAdapters/arxiv';
import { clinicalTrialsAdapter } from './apiAdapters/clinicalTrials';
import { crossrefAdapter } from './apiAdapters/crossref';
import { openAlexAdapter } from './apiAdapters/openAlex';
import { unpaywallAdapter } from './apiAdapters/unpaywall';
import { coreAdapter } from './apiAdapters/core';
import type { ApiAdapter } from './types';

interface SearchRequest {
    query: string;
    sources?: string[];
    maxResults?: number;
}

interface SearchResponse {
    articles: UnifiedArticle[];
    sourceStatuses: Record<string, {
        status: 'success' | 'error' | 'skipped';
        count: number;
        error?: string;
        fallbackUsed?: boolean;
    }>;
}

interface ApiStatus {
    configured: boolean;
    name: string;
    requiresKey: boolean;
}

interface StatusResponse {
    apis: Record<string, ApiStatus>;
    server: {
        nodeEnv: string;
        uptime: number;
    };
}

class ApiClient {
    private baseUrl = '/api'; // Uses Vite proxy
    private adapters: ApiAdapter[] = [
        pubmedAdapter,
        europePmcAdapter,
        plosAdapter,
        medrxivAdapter,
        arxivAdapter,
        clinicalTrialsAdapter,
        crossrefAdapter,
        openAlexAdapter,
        unpaywallAdapter,
        coreAdapter,
    ];

    private async parseJsonResponse(response: Response): Promise<any> {
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
            const text = await response.text();
            throw new Error(`Expected JSON response but received: ${text.slice(0, 80)}`);
        }
        return response.json();
    }

    private async searchArticlesClientSide(
        query: string,
        maxResults = 20
    ): Promise<SearchResponse> {
        const settled = await Promise.allSettled(
            this.adapters.map(async (adapter) => {
                const articles = await adapter.search(query, { maxResults });
                return { source: adapter.sourceName, articles };
            })
        );

        const sourceStatuses: SearchResponse['sourceStatuses'] = {};
        const allArticles: UnifiedArticle[] = [];

        settled.forEach((result, index) => {
            const source = this.adapters[index].sourceName;
            if (result.status === 'fulfilled') {
                sourceStatuses[source] = {
                    status: 'success',
                    count: result.value.articles.length,
                };
                allArticles.push(...result.value.articles);
            } else {
                sourceStatuses[source] = {
                    status: 'error',
                    count: 0,
                    error: result.reason instanceof Error ? result.reason.message : 'Unknown error',
                };
            }
        });

        const deduplicated = deduplicateArticles(allArticles);
        deduplicated.sort((a, b) => {
            if (a.peerReviewed !== b.peerReviewed) return a.peerReviewed ? -1 : 1;
            return (b.publicationDate ?? '').localeCompare(a.publicationDate ?? '');
        });

        return { articles: deduplicated, sourceStatuses };
    }

    async searchArticles(
        query: string,
        sources?: string[],
        maxResults = 20
    ): Promise<SearchResponse> {
        try {
            const response = await fetch(`${this.baseUrl}/search`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ query, sources, maxResults } as SearchRequest),
            });

            if (!response.ok) {
                const error = await this.parseJsonResponse(response).catch(() => ({ error: 'Unknown error' }));
                throw new Error(error.error || `HTTP ${response.status}`);
            }

            return await this.parseJsonResponse(response);
        } catch (error) {
            console.warn('Backend search unavailable; using client-side adapters.', error);
            return this.searchArticlesClientSide(query, maxResults);
        }
    }

    async chat(
        messages: { role: 'user' | 'assistant'; content: string }[],
        context: UnifiedArticle[]
    ): Promise<{ content: string }> {
        try {
            const responseText = await chatWithGemini(messages as any, context);
            return { content: responseText };
        } catch (error) {
            console.error("Gemini Chat Error:", error);
            throw error;
        }
    }

    async getStatus(): Promise<StatusResponse> {
        try {
            const response = await fetch(`${this.baseUrl}/status`);
            if (!response.ok) {
                throw new Error(`Failed to fetch status: ${response.status}`);
            }
            return await this.parseJsonResponse(response);
        } catch {
            return {
                apis: {},
                server: {
                    nodeEnv: 'client-only',
                    uptime: 0,
                },
            };
        }
    }

    async healthCheck(): Promise<{ status: string; timestamp: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/health`);
            return await this.parseJsonResponse(response);
        } catch {
            return { status: 'client-only', timestamp: new Date().toISOString() };
        }
    }
}

export const apiClient = new ApiClient();
