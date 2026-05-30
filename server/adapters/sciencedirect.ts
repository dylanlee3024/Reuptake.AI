import type { UnifiedArticle, SearchOptions, ApiAdapter } from '../types';
import { config } from '../config/env';

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
    if (!config.scienceDirectApiKey) {
        console.warn('⚠️  ScienceDirect API key not configured');
        return [];
    }

    const max = options?.maxResults ?? 20;
    const url = `https://api.elsevier.com/content/search/sciencedirect?query=${encodeURIComponent(query)}&count=${max}`;

    try {
        const response = await fetch(url, {
            headers: {
                'X-ELS-APIKey': config.scienceDirectApiKey,
                'Accept': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error(`ScienceDirect API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const entries = data['search-results']?.entry ?? [];

        return entries.map((entry: any) => {
            const title = entry['dc:title'] ?? '';
            const doi = entry['prism:doi'] ?? '';
            const authors = entry['dc:creator']?.split(';').map((a: string) => a.trim()) ?? [];
            const journal = entry['prism:publicationName'] ?? '';
            const date = entry['prism:coverDate'] ?? '';
            const abstract = entry['dc:description'] ?? '';
            const url = entry['prism:url'] ?? (doi ? `https://doi.org/${doi}` : '');

            return {
                id: `sciencedirect-${doi || entry['dc:identifier']}`,
                title,
                authors,
                journal,
                date,
                doi,
                abstract,
                peerReviewed: true,
                url,
                source: 'sciencedirect',
                sourceId: entry['dc:identifier'] ?? '',
                isPreprint: false,
                isClinicalTrial: false,
                publicationDate: date,
            };
        });
    } catch (error) {
        console.error('ScienceDirect search error:', error);
        throw error;
    }
}

export const scienceDirectAdapter: ApiAdapter = {
    search,
    sourceName: 'sciencedirect',
    requiresApiKey: true,
};
