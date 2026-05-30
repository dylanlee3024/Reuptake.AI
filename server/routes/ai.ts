import { Router, Request, Response } from 'express';
import { generateChatResponse } from '../adapters/gemini';
import type { UnifiedArticle } from '../types';

const router = Router();

interface ChatRequest {
    messages: { role: 'user' | 'assistant'; content: string }[];
    context: UnifiedArticle[];
}

router.post('/chat', async (req: Request, res: Response) => {
    try {
        const { messages, context } = req.body as ChatRequest;

        if (!messages || !Array.isArray(messages)) {
            res.status(400).json({ error: 'Messages array is required' });
            return;
        }

        // Stream fake response if no key? No, let's try real one.
        // But for better UX, if no key is configured, we should maybe fallback or error clear.
        // Adapter throws if no key.

        const responseText = await generateChatResponse(messages, context || []);

        // Return simpler JSON for now (streaming could be added later)
        res.json({ content: responseText });

    } catch (error) {
        console.error('Chat API error:', error);
        res.status(500).json({
            error: 'Failed to generate response',
            details: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
