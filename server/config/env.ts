import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export interface EnvConfig {
    // Server
    port: number;
    nodeEnv: string;
    apiEmail: string;

    // Medical Journal APIs
    pubmedApiKey?: string;
    semanticScholarKey?: string;
    scienceDirectApiKey?: string;
    openAlexKey?: string;
    coreApiKey?: string;

    // AI Services
    llamaParseApiKey?: string;
    claudeApiKey?: string;
    geminiApiKey?: string;

    // Stripe
    stripeSecretKey?: string;
    stripeWebhookSecret?: string;
    stripePriceResearcher?: string;
    stripePriceInstitution?: string;
}

function validateEnv(): EnvConfig {
    const config: EnvConfig = {
        port: parseInt(process.env.PORT || '3001', 10),
        nodeEnv: process.env.NODE_ENV || 'development',
        apiEmail: process.env.API_EMAIL || 'reuptakeai@example.com',

        pubmedApiKey: process.env.PUBMED_API_KEY,
        semanticScholarKey: process.env.SEMANTIC_SCHOLAR_KEY,
        scienceDirectApiKey: process.env.SCIENCEDIRECT_API_KEY,
        openAlexKey: process.env.OPENALEX_KEY,
        coreApiKey: process.env.CORE_API_KEY,

        llamaParseApiKey: process.env.LLAMAPARSE_API_KEY,
        claudeApiKey: process.env.CLAUDE_API_KEY,
        geminiApiKey: process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY,

        stripeSecretKey: process.env.STRIPE_SECRET_KEY,
        stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
        stripePriceResearcher: process.env.STRIPE_PRICE_RESEARCHER,
        stripePriceInstitution: process.env.STRIPE_PRICE_INSTITUTION,
    };

    // Log which keys are configured (without exposing actual values)
    console.log('🔑 API Keys Configuration:');
    console.log(`  PubMed: ${config.pubmedApiKey ? '✓' : '✗ (optional)'}`);
    console.log(`  Semantic Scholar: ${config.semanticScholarKey ? '✓' : '✗ (optional)'}`);
    console.log(`  ScienceDirect: ${config.scienceDirectApiKey ? '✓' : '✗ (optional)'}`);
    console.log(`  OpenAlex: ${config.openAlexKey ? '✓' : '✗ (optional)'}`);
    console.log(`  CORE: ${config.coreApiKey ? '✓' : '✗ (optional)'}`);
    console.log(`  LlamaParse: ${config.llamaParseApiKey ? '✓' : '✗ (optional)'}`);
    console.log(`  Claude: ${config.claudeApiKey ? '✓' : '✗ (optional)'}`);
    console.log(`  Gemini: ${config.geminiApiKey ? '✓' : '✗ (optional)'}`);
    console.log(`  Stripe: ${config.stripeSecretKey ? '✓' : '✗ (required for payments)'}`);

    return config;
}

export const config = validateEnv();
