import { create } from "zustand";
import type { ChatSession, ChatMsg, UnifiedArticle } from "@/services/types";
import {
    getChatSessions,
    addChatSession,
    updateChatSession,
    deleteChatSession,
} from "@/services/dataService";

const MAX_UNPINNED = 15;

interface ChatHistoryState {
    sessions: ChatSession[];
    activeSessionId: string | null;
    loading: boolean;

    fetchSessions: (userId: string) => Promise<void>;
    createSession: (userId: string, firstMessage: ChatMsg, searchResults: UnifiedArticle[], searchQuery: string) => Promise<string>;
    updateSessionMessages: (userId: string, sessionId: string, messages: ChatMsg[], searchResults?: UnifiedArticle[], searchQuery?: string) => Promise<void>;
    togglePin: (userId: string, sessionId: string) => Promise<void>;
    deleteSession: (userId: string, sessionId: string) => Promise<void>;
    setActiveSession: (sessionId: string | null) => void;
    clearActiveSession: () => void;
    pruneOldSessions: (userId: string) => Promise<void>;
}

function deriveTitle(content: string): string {
    // Use first ~50 chars of the first user message as the title
    const cleaned = content.replace(/\n/g, " ").trim();
    return cleaned.length > 50 ? cleaned.slice(0, 50) + "…" : cleaned;
}

export const useChatHistory = create<ChatHistoryState>((set, get) => ({
    sessions: [],
    activeSessionId: null,
    loading: false,

    fetchSessions: async (userId: string) => {
        set({ loading: true });
        try {
            const sessions = await getChatSessions(userId);
            set({ sessions });
        } catch (error) {
            console.error("Failed to fetch chat sessions", error);
            set({ sessions: [] });
        } finally {
            set({ loading: false });
        }
    },

    createSession: async (userId: string, firstMessage: ChatMsg, searchResults: UnifiedArticle[], searchQuery: string) => {
        const title = deriveTitle(firstMessage.content);
        const newSession: Omit<ChatSession, "id"> = {
            title,
            messages: [firstMessage],
            searchResults,
            searchQuery,
            pinned: false,
        };

        try {
            const saved = await addChatSession(userId, newSession);
            set((state) => ({
                sessions: [{ ...saved, id: saved.id } as ChatSession, ...state.sessions],
                activeSessionId: saved.id,
            }));
            return saved.id;
        } catch (error) {
            console.error("Failed to create chat session", error);
            throw error;
        }
    },

    updateSessionMessages: async (userId: string, sessionId: string, messages: ChatMsg[], searchResults?: UnifiedArticle[], searchQuery?: string) => {
        // Optimistic local update
        set((state) => ({
            sessions: state.sessions.map((s) =>
                s.id === sessionId ? {
                    ...s,
                    messages,
                    ...(searchResults !== undefined ? { searchResults } : {}),
                    ...(searchQuery !== undefined ? { searchQuery } : {}),
                } : s
            ),
        }));

        try {
            const updates: Partial<ChatSession> = { messages };
            if (searchResults !== undefined) updates.searchResults = searchResults;
            if (searchQuery !== undefined) updates.searchQuery = searchQuery;
            await updateChatSession(userId, sessionId, updates);
        } catch (error) {
            console.error("Failed to update chat session messages", error);
        }
    },

    togglePin: async (userId: string, sessionId: string) => {
        const session = get().sessions.find((s) => s.id === sessionId);
        if (!session) return;

        const newPinned = !session.pinned;

        // Optimistic update
        set((state) => ({
            sessions: state.sessions.map((s) =>
                s.id === sessionId ? { ...s, pinned: newPinned } : s
            ),
        }));

        try {
            await updateChatSession(userId, sessionId, { pinned: newPinned });
            // If we just unpinned, prune might be needed
            if (!newPinned) {
                await get().pruneOldSessions(userId);
            }
        } catch (error) {
            console.error("Failed to toggle pin", error);
            // Revert
            set((state) => ({
                sessions: state.sessions.map((s) =>
                    s.id === sessionId ? { ...s, pinned: !newPinned } : s
                ),
            }));
        }
    },

    deleteSession: async (userId: string, sessionId: string) => {
        set((state) => ({
            sessions: state.sessions.filter((s) => s.id !== sessionId),
            activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId,
        }));

        try {
            await deleteChatSession(userId, sessionId);
        } catch (error) {
            console.error("Failed to delete chat session", error);
        }
    },

    setActiveSession: (sessionId: string | null) => {
        set({ activeSessionId: sessionId });
    },

    clearActiveSession: () => {
        set({ activeSessionId: null });
    },

    pruneOldSessions: async (userId: string) => {
        const { sessions } = get();
        const unpinned = sessions.filter((s) => !s.pinned);

        if (unpinned.length <= MAX_UNPINNED) return;

        // Sessions are already ordered by updatedAt desc from fetch
        const toDelete = unpinned.slice(MAX_UNPINNED);

        for (const session of toDelete) {
            try {
                await deleteChatSession(userId, session.id);
            } catch (error) {
                console.error("Failed to prune session", session.id, error);
            }
        }

        set((state) => {
            const deleteIds = new Set(toDelete.map((s) => s.id));
            return {
                sessions: state.sessions.filter((s) => !deleteIds.has(s.id)),
                activeSessionId:
                    state.activeSessionId && deleteIds.has(state.activeSessionId)
                        ? null
                        : state.activeSessionId,
            };
        });
    },
}));
