import type { UnifiedArticle, SearchOptions, ApiAdapter } from '../types';
import { config } from '../config/env';

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
    if (!config.coreApiKey) {
        console.warn('⚠️  CORE API key not configured');
        return [];
    }

    const max = options?.maxResults ?? 20;
    const url = `https://api.core.ac.uk/v3/search/works`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${config.coreApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                q: query,
                limit: max,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            if (response.status >= 500) {
                console.warn(`⚠️ CORE API Server Error (${response.status}). Returning empty results.`);
                console.warn(`Error details: ${errorText.substring(0, 200)}`);
                return [];
            }
            console.error(`CORE API Error (${response.status}):`, errorText);
            throw new Error(`CORE API error: ${response.status} - ${errorText.substring(0, 200)}`);
        }

        const data = await response.json();
        const results = data.results ?? [];

        return results.map((item: any) => {
            const doi = item.doi ?? '';
            // Extract journal as string - CORE returns it as an array or object
            let journalName = '';
            if (Array.isArray(item.journals) && item.journals.length > 0) {
                const journal = item.journals[0];
                // Journal can be a string or an object with title/identifiers
                if (typeof journal === 'string') {
                    journalName = journal;
                } else if (journal && typeof journal === 'object') {
                    journalName = journal.title || journal.identifiers?.[0] || '';
                }
            }

            return {
                id: `core-${item.id}`,
                title: item.title ?? '',
                authors: item.authors?.map((a: any) => a.name) ?? [],
                journal: journalName,
                date: item.publishedDate ?? item.yearPublished ?? '',
                doi,
                abstract: item.abstract ?? '',
                peerReviewed: false,
                url: doi ? `https://doi.org/${doi}` : item.downloadUrl ?? '',
                source: 'core',
                sourceId: item.id,
                openAccessUrl: item.downloadUrl,
                isPreprint: false,
                isClinicalTrial: false,
                publicationDate: item.publishedDate ?? item.yearPublished ?? '',
            };
        });
    } catch (error) {
        console.error('CORE search error:', error);
        throw error;
    }
}

export const coreAdapter: ApiAdapter = {
    search,
    sourceName: 'core',
    requiresApiKey: true,
};
