import { Router, Request, Response } from 'express';
import { config } from '../config/env';
import { pubmedAdapter } from '../adapters/pubmed';
import { scienceDirectAdapter } from '../adapters/sciencedirect';
import { semanticScholarAdapter } from '../adapters/semanticscholar';
import { coreAdapter } from '../adapters/core';
import { openAlexAdapter } from '../adapters/openAlex';
import { bioRxivAdapter } from '../adapters/bioRxiv';
import { clinicalTrialsAdapter } from '../adapters/clinicalTrials';
import { europePmcAdapter } from '../adapters/europepmc';
import { plosAdapter } from '../adapters/plos';

const router = Router();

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

router.get('/status', (req: Request, res: Response) => {
    const response: StatusResponse = {
        apis: {
            pubmed: {
                configured: !!config.pubmedApiKey || true, // PubMed works without key
                name: 'PubMed',
                requiresKey: false,
            },
            sciencedirect: {
                configured: !!config.scienceDirectApiKey,
                name: 'ScienceDirect',
                requiresKey: true,
            },
            semanticscholar: {
                configured: !!config.semanticScholarKey || true, // Works without key
                name: 'Semantic Scholar',
                requiresKey: false,
            },
            core: {
                configured: !!config.coreApiKey,
                name: 'CORE',
                requiresKey: true,
            },
            llamaparse: {
                configured: !!config.llamaParseApiKey,
                name: 'LlamaParse',
                requiresKey: true,
            },
            claude: {
                configured: !!config.claudeApiKey,
                name: 'Claude AI',
                requiresKey: true,
            },
            gemini: {
                configured: !!config.geminiApiKey,
                name: 'Gemini AI',
                requiresKey: true,
            },
            openalex: {
                configured: true, // Key optional
                name: 'OpenAlex',
                requiresKey: false,
            },
            biorxiv: {
                configured: true, // Uses Europe PMC
                name: 'bioRxiv',
                requiresKey: false,
            },
            clinicaltrials: {
                configured: true,
                name: 'ClinicalTrials.gov',
                requiresKey: false,
            },
            europepmc: {
                configured: true,
                name: 'Europe PMC',
                requiresKey: false,
            },
            plos: {
                configured: true,
                name: 'PLOS',
                requiresKey: false,
            },
        },
        server: {
            nodeEnv: config.nodeEnv,
            uptime: process.uptime(),
        },
    };

    res.json(response);
});

export default router;
