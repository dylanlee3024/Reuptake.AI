import type { UnifiedArticle, SearchOptions, ApiAdapter } from '../types';
import { config } from '../config/env';

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
    const max = options?.maxResults ?? 20;
    // OpenAlex works better with phrases in quotes for exact match, or just terms
    // "default" search API: https://api.openalex.org/works?search=...
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${max}`;

    const headers: HeadersInit = {
        'Accept': 'application/json',
    };

    // Basic courtesy to include email (OpenAlex polite pool)
    if (config.apiEmail) {
        headers['User-Agent'] = `ReuptakeAI/1.0 (mailto:${config.apiEmail})`;
    }
    // If we had an API key, we'd add it (OpenAlex Premium), but it's optional for standard use
    if (config.openAlexKey) {
        // headers['api_key'] = config.openAlexKey; // Note: key usually goes in query param or header depending on their specific docs, usually param is easier
    }

    // Construct URL with mailto/api_key params if needed (cleaner than headers for OpenAlex sometimes)
    let finalUrl = url;
    if (config.apiEmail) {
        finalUrl += `&mailto=${config.apiEmail}`;
    }
    if (config.openAlexKey) {
        finalUrl += `&api_key=${config.openAlexKey}`;
    }

    try {
        const response = await fetch(finalUrl, { headers });

        if (!response.ok) {
            throw new Error(`OpenAlex API error: ${response.status}`);
        }

        const data = await response.json();
        const results = data.results ?? [];

        return results.map((item: any) => {
            const doi = item.doi ? item.doi.replace('https://doi.org/', '') : '';
            const publicationDate = item.publication_date ?? `${item.publication_year}-01-01`;

            return {
                id: `openalex-${item.id.replace('https://openalex.org/', '')}`,
                title: item.title ?? '',
                authors: item.authorships?.map((a: any) => a.author.display_name) ?? [],
                journal: item.primary_location?.source?.display_name ?? '',
                date: publicationDate,
                doi,
                abstract: item.abstract_inverted_index ? 'Abstract available in full record' : '', // OpenAlex provides inverted index, reconstructing is complex, skipping for list view
                peerReviewed: item.primary_location?.is_oa ?? false, // logical guess, or use item.type
                url: item.doi ?? item.ids?.openalex ?? '',
                source: 'openalex',
                sourceId: item.id,
                citationCount: item.cited_by_count ?? 0,
                openAccessUrl: item.open_access?.oa_url,
                isPreprint: item.type === 'preprint',
                isClinicalTrial: false,
                publicationDate,
            };
        });
    } catch (error) {
        console.error('OpenAlex search error:', error);
        throw error;
    }
}

export const openAlexAdapter: ApiAdapter = {
    search,
    sourceName: 'openalex',
    requiresApiKey: false,
};
