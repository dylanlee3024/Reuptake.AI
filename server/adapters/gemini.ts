import { config } from '../config/env';
import type { UnifiedArticle } from '../types';

interface Message {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

interface GeminiResponse {
    candidates?: {
        content: {
            parts: {
                text: string;
            }[];
        };
    }[];
    error?: {
        message: string;
    }
}

const SYSTEM_INSTRUCTION = `You are a helpful and precise medical research assistant designed to help researchers analyze scientific literature. 
You have access to a specific set of retrieved articles (context). 
Always base your answers primarily on the provided context. 
If the answer is not in the context, use your general knowledge but explicitly state that the information comes from outside the provided sources.
Cite your sources using the format [1], [2], etc., corresponding to the article numbers provided in the context.
Be concise, professional, and objective.`;

export async function generateChatResponse(messages: Message[], context: UnifiedArticle[]): Promise<string> {
    if (!config.geminiApiKey) {
        throw new Error('Gemini API key not configured');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite-preview-02-05:generateContent?key=${config.geminiApiKey}`;

    // Format context for the model
    const contextText = context.map((article, index) => `
[${index + 1}] Title: ${article.title}
Authors: ${article.authors.join(', ')}
Journal: ${article.journal} (${article.publicationDate})
Abstract: ${article.abstract}
`).join('\n---\n');

    // construct the prompt
    // Gemini 1.5 REST API structure
    const contents = [
        {
            role: 'user',
            parts: [{ text: `System Instruction: You are an expert in biology, medicine, pharmacology, neuroscience, clinical medicine, published works, and research. Please answer this question professionally, with some creativity and specifc nuance.${SYSTEM_INSTRUCTION}\n\nContext Articles:\n${contextText}` }]
        },
        ...messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
        }))
    ];

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents,
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 1000,
                }
            })
        });

        if (!response.ok) {
            const err = await response.json() as any;
            throw new Error(`Gemini API error: ${err.error?.message || response.statusText}`);
        }

        const data = await response.json() as GeminiResponse;

        if (data.error) {
            throw new Error(data.error.message);
        }

        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
            throw new Error('No response content from Gemini');
        }

        return text;

    } catch (error) {
        console.error('Gemini adapter error:', error);
        throw error;
    }
}
