import type { UnifiedArticle, SearchOptions, ApiAdapter } from '../types';

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
    const max = options?.maxResults ?? 20;
    // ClinicalTrials.gov API v2
    const url = `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(query)}&pageSize=${max}&format=json`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`ClinicalTrials.gov API error: ${response.status}`);
        }

        const data = await response.json();
        const studies = data.studies ?? [];

        return studies.map((study: any) => {
            const protocol = study.protocolSection;
            const status = protocol?.statusModule?.overallStatus;
            const id = protocol?.identificationModule?.nctId;
            const title = protocol?.identificationModule?.briefTitle;
            const conditions = protocol?.conditionsModule?.conditions?.join(', ') ?? '';
            const phases = protocol?.designModule?.phases?.join(', ') ?? '';
            const date = protocol?.statusModule?.startDateStruct?.date ?? '';

            return {
                id: `clinicaltrials-${id}`,
                title: title ?? 'Untitled Clinical Trial',
                authors: protocol?.sponsorCollaboratorsModule?.leadSponsor?.name ? [protocol.sponsorCollaboratorsModule.leadSponsor.name] : [],
                journal: 'ClinicalTrials.gov',
                date: date,
                doi: '',
                abstract: protocol?.descriptionModule?.briefSummary ?? conditions,
                peerReviewed: false,
                url: `https://clinicaltrials.gov/study/${id}`,
                source: 'clinicaltrials',
                sourceId: id,
                isPreprint: false,
                isClinicalTrial: true,
                trialStatus: status,
                trialPhase: phases,
                publicationDate: date,
            };
        });
    } catch (error) {
        console.error('ClinicalTrials search error:', error);
        throw error;
    }
}

export const clinicalTrialsAdapter: ApiAdapter = {
    search,
    sourceName: 'clinicaltrials',
    requiresApiKey: false,
};
