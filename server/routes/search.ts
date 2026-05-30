import { Router, Request, Response } from 'express';
import { pubmedAdapter } from '../adapters/pubmed';
import { scienceDirectAdapter } from '../adapters/sciencedirect';
import { semanticScholarAdapter } from '../adapters/semanticscholar';
import { coreAdapter } from '../adapters/core';
import { openAlexAdapter } from '../adapters/openAlex';
import { bioRxivAdapter } from '../adapters/bioRxiv';
import { clinicalTrialsAdapter } from '../adapters/clinicalTrials';
import { europePmcAdapter } from '../adapters/europepmc';
import { plosAdapter } from '../adapters/plos';
import type { UnifiedArticle, ApiAdapter } from '../types';

const router = Router();

// Registry of all available adapters
const adapters: ApiAdapter[] = [
    pubmedAdapter,
    scienceDirectAdapter,
    semanticScholarAdapter,
    coreAdapter,
    openAlexAdapter,
    bioRxivAdapter,
    clinicalTrialsAdapter,
    europePmcAdapter,
    plosAdapter,
];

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

router.post('/search', async (req: Request, res: Response) => {
    try {
        const { query, sources, maxResults = 50 }: SearchRequest = req.body;

        if (!query || typeof query !== 'string') {
            res.status(400).json({ error: 'Query is required' });
            return;
        }

        // Filter adapters based on requested sources
        const selectedAdapters = sources
            ? adapters.filter(a => sources.includes(a.sourceName))
            : adapters;

        console.log(`🔍 Searching for: "${query}" across ${selectedAdapters.length} sources`);

        // Execute searches in parallel
        const results = await Promise.allSettled(
            selectedAdapters.map(async (adapter) => {
                try {
                    const articles = await adapter.search(query, { maxResults });
                    return {
                        source: adapter.sourceName,
                        articles,
                        status: 'success' as const,
                        count: articles.length,
                    };
                } catch (error) {
                    console.error(`❌ ${adapter.sourceName} search failed:`, error);
                    return {
                        source: adapter.sourceName,
                        articles: [] as UnifiedArticle[],
                        status: 'error' as const,
                        count: 0,
                        error: error instanceof Error ? error.message : 'Unknown error',
                    };
                }
            })
        );

        // Aggregate results
        const allArticles: UnifiedArticle[] = [];
        const sourceStatuses: SearchResponse['sourceStatuses'] = {};

        for (const result of results) {
            if (result.status === 'fulfilled') {
                allArticles.push(...result.value.articles);
                sourceStatuses[result.value.source] = {
                    status: result.value.status,
                    count: result.value.count,
                    error: result.value.error,
                };
            }
        }

        console.log(`✅ Found ${allArticles.length} total articles`);

        const response: SearchResponse = {
            articles: allArticles,
            sourceStatuses,
        };

        res.json(response);
    } catch (error) {
        console.error('Search route error:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

export default router;
