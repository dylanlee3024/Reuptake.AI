import type { UnifiedArticle, SearchOptions, ApiAdapter } from '../types';
import { config } from '../config/env';

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
    const max = options?.maxResults ?? 20;
    const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${max}&fields=paperId,title,authors,year,abstract,citationCount,isOpenAccess,openAccessPdf,journal,publicationDate,externalIds`;

    const headers: HeadersInit = {
        'Accept': 'application/json',
    };

    // Add API key if available
    if (config.semanticScholarKey) {
        headers['x-api-key'] = config.semanticScholarKey;
    }

    try {
        const response = await fetch(url, { headers });

        if (response.status === 429) {
            console.warn('⚠️ Semantic Scholar rate limit exceeded (429). Returning empty results.');
            return [];
        }

        if (!response.ok) {
            throw new Error(`Semantic Scholar API error: ${response.status}`);
        }

        const data = await response.json();
        const papers = data.data ?? [];

        return papers.map((paper: any) => {
            const doi = paper.externalIds?.DOI ?? '';
            return {
                id: `semanticscholar-${paper.paperId}`,
                title: paper.title ?? '',
                authors: paper.authors?.map((a: any) => a.name) ?? [],
                journal: paper.journal?.name ?? '',
                date: paper.publicationDate ?? `${paper.year}-01-01`,
                doi,
                abstract: paper.abstract ?? '',
                peerReviewed: true,
                url: doi ? `https://doi.org/${doi}` : `https://www.semanticscholar.org/paper/${paper.paperId}`,
                source: 'semanticscholar',
                sourceId: paper.paperId,
                citationCount: paper.citationCount ?? 0,
                openAccessUrl: paper.openAccessPdf?.url,
                isPreprint: false,
                isClinicalTrial: false,
                publicationDate: paper.publicationDate ?? `${paper.year}-01-01`,
            };
        });
    } catch (error) {
        console.error('Semantic Scholar search error:', error);
        throw error;
    }
}

export const semanticScholarAdapter: ApiAdapter = {
    search,
    sourceName: 'semanticscholar',
    requiresApiKey: false,
};
