import type { UnifiedArticle, SearchOptions, ApiAdapter } from '../types';

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
    const max = options?.maxResults ?? 20;
    // PLOS Search API: https://api.plos.org/search?q=...
    const url = `https://api.plos.org/search?q=${encodeURIComponent(query)}&wt=json&rows=${max}`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`PLOS API error: ${response.status}`);

        const data = await response.json();
        const docs = data.response?.docs ?? [];

        return docs.map((doc: any) => {
            const date = doc.publication_date ?? '';
            return {
                id: `plos-${doc.id}`,
                title: doc.title_display ?? doc.title ?? '',
                authors: doc.author_display ?? [],
                journal: doc.journal ?? 'PLOS',
                date: date,
                doi: doc.id ?? '', // PLOS uses DOI as ID often
                abstract: doc.abstract ? doc.abstract[0] : '', // PLOS returns abstract as array often
                peerReviewed: true, // PLOS is peer reviewed
                url: `https://journals.plos.org/plosone/article?id=${doc.id}`,
                source: 'plos',
                sourceId: doc.id,
                isPreprint: false,
                isClinicalTrial: false,
                publicationDate: date,
            };
        });
    } catch (error) {
        // PLOS API sometimes errors on complex queries
        console.error('PLOS search error:', error);
        return []; // Return empty instead of failing hard
    }
}

export const plosAdapter: ApiAdapter = {
    search,
    sourceName: 'plos',
    requiresApiKey: false,
};
