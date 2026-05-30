import type { UnifiedArticle, SearchOptions, ApiAdapter } from '../types';

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
    const max = options?.maxResults ?? 20;
    // Europe PMC API: https://europepmc.org/RestfulWebService
    // Query format: (query) AND (SRC:MED OR SRC:PPR ...)
    // We can just search everything.
    // Note: bioRxiv adapter also uses Europe PMC but filters for preprints.
    // This adapter will be general purpose.

    const encodedQuery = encodeURIComponent(query);
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodedQuery}&format=json&pageSize=${max}`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Europe PMC error: ${response.status}`);

        const data = await response.json();
        const results = data.resultList?.result ?? [];

        return results.map((item: any) => {
            return {
                id: `europepmc-${item.id}`,
                title: item.title,
                authors: item.authorString?.split(', ') ?? [],
                journal: item.journalTitle ?? 'Europe PMC',
                date: item.firstPublicationDate ?? '',
                doi: item.doi ?? '',
                abstract: item.abstractText ?? '',
                peerReviewed: item.pubTypeList?.pubType?.includes('Journal Article') ?? false,
                url: item.doi ? `https://doi.org/${item.doi}` : `https://europepmc.org/article/${item.source}/${item.id}`,
                source: 'europepmc',
                sourceId: item.id,
                isPreprint: item.pubTypeList?.pubType?.includes('Preprint') ?? false,
                isClinicalTrial: false,
                publicationDate: item.firstPublicationDate ?? ''
            };
        });

    } catch (error) {
        console.error('Europe PMC search error:', error);
        throw error;
    }
}

export const europePmcAdapter: ApiAdapter = {
    search,
    sourceName: 'europepmc',
    requiresApiKey: false,
};
