import { GoogleGenerativeAI } from "@google/generative-ai";
import { UnifiedArticle, ChatMsg } from "./types";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

let genAI: GoogleGenerativeAI | null = null;
const STABLE_MODEL = "gemini-2.0-flash";

if (API_KEY) {
    genAI = new GoogleGenerativeAI(API_KEY);
}

export const getGeminiModel = () => {
    if (!genAI) {
        if (import.meta.env.VITE_GEMINI_API_KEY) {
            genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);
        } else {
            throw new Error("Gemini API Key is not set");
        }
    }
    return genAI.getGenerativeModel({ model: STABLE_MODEL });
};

/**
 * Decompose a complex research question into 3-5 distinct sub-topics.
 * Each sub-topic targets a different research angle (mechanisms, substances, pathways, interventions).
 * This replaces the old flat keyword extraction with structured multi-angle decomposition.
 */
export interface DecomposedQuestion {
    subTopics: string[];      // Human-readable sub-topic labels (displayed as badges)
    searchQueries: string[];  // PubMed-optimized search queries (one per sub-topic)
}

export const decomposeResearchQuestion = async (prompt: string): Promise<DecomposedQuestion> => {
    try {
        getGeminiModel();
    } catch (e) {
        console.error("Gemini init error:", e);
        return { subTopics: [prompt.trim()], searchQueries: [prompt.trim()] };
    }

    const decompose = async (modelName: string): Promise<DecomposedQuestion> => {
        if (!genAI) throw new Error("Gemini not initialized");
        const model = genAI.getGenerativeModel({ model: modelName });

        const result = await model.generateContent({
            contents: [{
                role: "user", parts: [{
                    text: `You are an expert medical research strategist. Given a user's health/medical question, decompose it into 3-5 DISTINCT research sub-topics that together would provide a comprehensive understanding.

Each sub-topic should target a DIFFERENT ANGLE:
- The underlying biological MECHANISMS and pathways
- How specific SUBSTANCES or compounds work at the molecular level
- The PATHOLOGY or disease process involved
- Evidence-based INTERVENTIONS and their mechanisms of action
- Relevant SYSTEMS biology (receptor systems, signaling cascades, etc.)

For each sub-topic, provide:
1. A short human-readable LABEL (2-5 words, title case)
2. A corresponding PubMed-optimized SEARCH QUERY (2-6 words, medical terminology)

Format your response EXACTLY like this, one sub-topic per line:
LABEL | SEARCH QUERY

Example:
Question: "How does cerebrolysin help the brain recover from weed usage?"

Cerebrolysin Neurotrophic Mechanisms | cerebrolysin BDNF NGF neuroprotection
Cannabis Neurotoxicity | cannabis neurotoxicity hippocampus prefrontal cortex
Endocannabinoid System Recovery | endocannabinoid CB1 receptor downregulation recovery
Neuroplasticity & Brain Repair | neuroplasticity pharmacological intervention substance use
Neuropeptide Therapy Evidence | cerebrolysin clinical trials cognitive impairment

User's question: "${prompt}"

Sub-topics:` }]
            }],
            generationConfig: {
                maxOutputTokens: 500,
                temperature: 0.3,
            },
        });

        const text = result.response.text();
        const lines = text.split('\n')
            .map(line => line.replace(/^[-\d.*•)]+\s*/, '').trim())
            .filter(line => line.includes('|') && line.length > 5);

        if (lines.length === 0) {
            // Fallback: treat as flat keywords
            return { subTopics: [prompt.trim()], searchQueries: [prompt.trim()] };
        }

        const subTopics: string[] = [];
        const searchQueries: string[] = [];

        for (const line of lines) {
            const [label, query] = line.split('|').map(s => s.trim());
            if (label && query) {
                subTopics.push(label);
                searchQueries.push(query);
            }
        }

        return { subTopics, searchQueries };
    };

    try {
        return await decompose(STABLE_MODEL);
    } catch (error) {
        console.error("Question decomposition completely failed:", error);
        return { subTopics: [prompt.trim()], searchQueries: [prompt.trim()] };
    }
};

const CHAT_MODEL_FALLBACKS = [
    { name: STABLE_MODEL, maxTokens: 4096 },
    { name: "gemini-2.5-flash", maxTokens: 8192 },
    { name: "gemini-2.5-pro", maxTokens: 8192 },
];

const isModelNotFoundError = (error: unknown): boolean => {
    const message = error instanceof Error ? error.message : String(error);
    return message.includes("404") || message.toLowerCase().includes("not found");
};

/**
 * Backward-compatible wrapper: extracts just the search queries from decomposition.
 * Used by any code that still calls extractSearchKeywords.
 */
export const extractSearchKeywords = async (prompt: string): Promise<string[]> => {
    const { searchQueries } = await decomposeResearchQuestion(prompt);
    return searchQueries;
};

// Select the most relevant articles for context (limit to avoid overwhelming the model)
function selectRelevantArticles(articles: UnifiedArticle[], query: string, maxArticles = 15): UnifiedArticle[] {
    if (articles.length <= maxArticles) return articles;

    // Simple scoring based on keyword matching + peer review bonus
    const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);

    const scored = articles.map(article => {
        let score = 0;
        const text = (article.title + " " + article.abstract).toLowerCase();

        // Keyword match score
        keywords.forEach(kw => {
            if (text.includes(kw)) score += 1;
        });

        // Peer review bonus
        if (article.journal && !article.journal.includes("Preprint")) score += 2;

        // Abstract length bonus (longer abstracts usually contain more info)
        if (article.abstract && article.abstract.length > 500) score += 1;

        // Boost articles with citation counts
        if (article.citationCount && article.citationCount > 0) score += Math.min(article.citationCount / 10, 3);

        return { article, score };
    });

    // Sort by score descending and take top N
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, maxArticles).map(s => s.article);
}

/**
 * Deep Research orchestrator.
 * 1. Decomposes the question into sub-topics
 * 2. Searches each sub-topic in parallel
 * 3. Returns combined article pool + sub-topic metadata
 */
export interface DeepResearchResult {
    subTopics: string[];
    articles: UnifiedArticle[];
    /** Maps sub-topic label → array of article IDs found for that sub-topic */
    subTopicArticleMap: Record<string, string[]>;
}

export const deepResearch = async (
    question: string,
    searchFn: (query: string, sources?: string[], maxResults?: number) => Promise<{ articles: UnifiedArticle[] }>,
    onProgress?: (step: string) => void
): Promise<DeepResearchResult> => {
    onProgress?.("Decomposing question into sub-topics...");
    const { subTopics, searchQueries } = await decomposeResearchQuestion(question);
    console.log("Decomposed into sub-topics:", subTopics, searchQueries);

    // Search each sub-topic in parallel
    const subTopicArticleMap: Record<string, string[]> = {};
    const allArticles: UnifiedArticle[] = [];
    const seenIds = new Set<string>();

    const searchPromises = searchQueries.map(async (query, idx) => {
        const label = subTopics[idx] || query;
        onProgress?.(`Searching: ${label}...`);
        try {
            // Increased limit from 8 to 15 for better yield
            let result = await searchFn(query, undefined, 15);
            let articles = result.articles || [];

            // Fallback strategy: if specific query fails, try broader terms
            if (articles.length === 0 && query.split(' ').length > 2) {
                // Try just the first 2 terms (usually the core subject + 1 descriptor)
                const broaderQuery = query.split(' ').slice(0, 2).join(' '); // e.g., "Cerebrolysin BDNF"
                console.log(`⚠️ Sub-topic "${label}": 0 results. Retrying with broader query: "${broaderQuery}"`);

                try {
                    const fallbackResult = await searchFn(broaderQuery, undefined, 15);
                    if (fallbackResult.articles && fallbackResult.articles.length > 0) {
                        articles = fallbackResult.articles;
                    }
                } catch (fallbackError) {
                    console.warn(`Fallback search failed for "${label}":`, fallbackError);
                }
            }

            subTopicArticleMap[label] = articles.map(a => a.id);

            for (const article of articles) {
                if (!seenIds.has(article.id)) {
                    seenIds.add(article.id);
                    allArticles.push(article);
                }
            }
            console.log(`Sub-topic "${label}": found ${articles.length} articles`);
        } catch (error) {
            console.error(`Search failed for sub-topic "${label}":`, error);
            subTopicArticleMap[label] = [];
        }
    });

    await Promise.all(searchPromises);
    onProgress?.(`Found ${allArticles.length} articles across ${subTopics.length} sub-topics`);

    return { subTopics, articles: allArticles, subTopicArticleMap };
};

export const chatWithGemini = async (
    history: ChatMsg[],
    contextArticles: UnifiedArticle[],
    subTopics?: string[],
    subTopicArticleMap?: Record<string, string[]>
): Promise<string> => {
    try {
        getGeminiModel();

        // Get the user's latest question for relevance scoring
        const lastUserMessage = [...history].reverse().find(m => m.role === 'user')?.content ?? '';

        // Select the most relevant articles (max 20 for deep research)
        const selectedArticles = selectRelevantArticles(contextArticles, lastUserMessage, 20);

        // Build article context WITH sub-topic labels
        let contextText = "";
        if (selectedArticles.length > 0) {
            contextText = `\n\nYou have access to ${selectedArticles.length} medical research articles (from ${contextArticles.length} total found across ${subTopics?.length || 1} research angles). Here they are:\n\n`;

            // If we have sub-topic mapping, group articles by sub-topic for clarity
            if (subTopics && subTopicArticleMap && subTopics.length > 1) {
                contextText += `RESEARCH ANGLES EXPLORED:\n`;
                subTopics.forEach((topic, i) => {
                    const articleIds = subTopicArticleMap[topic] || [];
                    contextText += `  ${i + 1}. ${topic} (${articleIds.length} articles found)\n`;
                });
                contextText += `\n`;
            }

            selectedArticles.forEach((a, i) => {
                // Find which sub-topic(s) this article belongs to
                let topicLabels = '';
                if (subTopicArticleMap) {
                    const topics = Object.entries(subTopicArticleMap)
                        .filter(([_, ids]) => ids.includes(a.id))
                        .map(([label]) => label);
                    if (topics.length > 0) topicLabels = ` [Found via: ${topics.join(', ')}]`;
                }

                contextText += `[${i + 1}] "${a.title}"${topicLabels}\n`;
                contextText += `    Authors: ${a.authors.slice(0, 5).join(", ")}${a.authors.length > 5 ? ' et al.' : ''}\n`;
                contextText += `    Journal: ${a.journal || 'N/A'} | Date: ${a.date || 'N/A'}`;
                if (a.citationCount) contextText += ` | Citations: ${a.citationCount}`;
                contextText += `\n`;
                if (a.abstract && a.abstract.length > 10) {
                    contextText += `    Abstract: ${a.abstract}\n`;
                }
                contextText += `\n`;
            });
        }

        // Build sub-topic awareness for the prompt
        const subTopicContext = subTopics && subTopics.length > 1
            ? `\n\nThe user's question has been decomposed into these research sub-topics: ${subTopics.map((t, i) => `(${i + 1}) ${t}`).join(', ')}. Articles have been gathered from EACH of these angles independently. Your job is to find the CONNECTIONS between these different research angles.`
            : '';

        const systemInstruction = `You are an expert in biology, medicine, pharmacology, neuroscience, and clinical research. You specialize in finding non-obvious connections across different fields of research.

Reason rigorously in the background: decompose the problem, map evidence quality, connect mechanisms across research angles, synthesize practical implications, and note uncertainty.

OUTPUT STYLE (important):
- Do NOT expose your internal rubric or step labels (no "Step 1/2", "Decompose", "Evidence Map", etc.) unless the user explicitly asks for that format.
- Default to high-signal answers that are thorough but not bloated (typically 220-420 words).
- Use short sections only when needed (2-4 max) with natural clinical titles.
- Lead with the direct answer, then supporting evidence and caveats.
- Prioritize the strongest findings and skip repetitive background.
- Keep mechanism explanations concrete and insight-dense.
- Use frequent bracket citations like [1], [2] for evidence-backed claims throughout the response.
- Clearly separate direct evidence vs. inference/extrapolation.
- If evidence is weak or indirect, say so plainly.

CONTENT QUALITY:
- Reveal connections a surface-level summary would miss.
- Distinguish human clinical evidence from animal/in-vitro data.
- Integrate outside domain knowledge when it improves synthesis, but label it explicitly as inference/background (not direct from cited articles).
- Prioritize emergent properties: synergistic, antagonistic, pathway-level, or systems-level effects that arise only when findings are combined.
- Prefer actionable conclusions over exhaustive lists.
- End with a brief bottom-line recommendation when appropriate.${subTopicContext}${contextText}`;

        // Convert history to Gemini format
        const recentHistory = history.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.content }]
        }));

        const lastMessage = recentHistory.pop();
        if (!lastMessage) return "I'm ready to help. Ask me a question about the research articles.";

        const modelAck = "Understood. I will reason through decomposition and evidence mapping internally, then provide a professional, citation-dense synthesis that emphasizes emergent insights and clear conclusions without exposing internal step labels.";

        for (const { name, maxTokens } of CHAT_MODEL_FALLBACKS) {
            try {
                console.log(`Attempting chat with ${name}...`);
                const chatModel = genAI!.getGenerativeModel({ model: name });
                const chat = chatModel.startChat({
                    history: [
                        { role: "user", parts: [{ text: systemInstruction }] },
                        { role: "model", parts: [{ text: modelAck }] },
                        ...recentHistory
                    ],
                    generationConfig: {
                        maxOutputTokens: maxTokens,
                        temperature: 0.7,
                    }
                });

                const result = await chat.sendMessage(lastMessage.parts[0].text);
                const response = await result.response;
                return response.text();
            } catch (error: any) {
                if (isModelNotFoundError(error)) {
                    console.warn(`${name} not available, trying next model.`);
                } else {
                    console.warn(`${name} failed:`, error.message);
                }
                continue;
            }
        }

        throw new Error("All models failed");

    } catch (error) {
        console.error("Gemini API Error (All models failed):", error);
        throw error;
    }
};
