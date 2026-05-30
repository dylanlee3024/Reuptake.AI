import { create } from "zustand";
import {
  getArticles,
  getCollections,
  addCollection as addCollectionService,
  deleteCollection as deleteCollectionService,
  updateCollection as updateCollectionService,
  addArticle as addArticleService,
  deleteArticle as deleteArticleService
} from "@/services/dataService";
import type { UnifiedArticle, ChatMsg } from "@/services/types";
import { Collection } from "@/data/mockData"; // Keep for types if needed, or move to types.ts

export interface CollectionWithArticles {
  id: string;
  name: string;
  articleIds: string[];
  articles: UnifiedArticle[];
  color: string;
  chatHistory: ChatMsg[];
  creator: string;
}

interface RelatedWorksContext {
  title: string;
  doi?: string;
  collectionId: string;
}

interface CollectionsState {
  collections: CollectionWithArticles[];
  loading: boolean;
  relatedWorksContext: RelatedWorksContext | null;

  fetchCollections: (userId: string) => Promise<void>;
  addCollection: (userId: string, name: string) => Promise<void>;
  deleteCollection: (userId: string, collectionId: string) => Promise<void>;

  addArticleToCollection: (userId: string, collectionId: string, article: UnifiedArticle) => Promise<void>;
  removeArticleFromCollection: (userId: string, collectionId: string, articleId: string) => Promise<void>;

  setRelatedWorksContext: (ctx: RelatedWorksContext | null) => void;
  triggerRelatedWorks: (title: string, doi: string | undefined, collectionId: string) => void;
  addChatMessage: (userId: string, collectionId: string, message: ChatMsg) => Promise<void>;
  clearChatHistory: (userId: string, collectionId: string) => Promise<void>;
}

const colors = ["174 84% 32%", "262 83% 58%", "24 95% 53%", "340 65% 47%", "222 84% 30%"];

export const useCollections = create<CollectionsState>((set, get) => ({
  collections: [],
  loading: false,
  relatedWorksContext: null,

  fetchCollections: async (userId: string) => {
    set({ loading: true });
    try {
      const [collections, allArticles] = await Promise.all([
        getCollections(userId),
        getArticles(userId)
      ]);

      const mappedCollections = Array.isArray(collections) ? collections.map(c => ({
        ...c,
        articleIds: c.articleIds || [],
        articles: (c.articleIds || []).map(id => allArticles.find(a => a.id === id)).filter((a): a is UnifiedArticle => !!a),
        chatHistory: c.chatHistory || [],
        creator: c.creator || "You",
        color: c.color || colors[0]
      })) : [];

      set({ collections: mappedCollections });
    } catch (error) {
      console.error("Failed to fetch collections or articles", error);
      set({ collections: [] });
    } finally {
      set({ loading: false });
    }
  },

  addCollection: async (userId, name) => {
    try {
      const color = colors[get().collections.length % colors.length];
      const newCol = await addCollectionService(userId, {
        name,
        articleIds: [],
        color
      });

      set((state) => ({
        collections: [
          ...state.collections,
          {
            ...newCol,
            articleIds: [],
            articles: [],
            chatHistory: [],
            creator: "You",
          },
        ],
      }));
    } catch (error) {
      console.error("Failed to add collection", error);
      throw error;
    }
  },

  deleteCollection: async (userId, collectionId) => {
    await deleteCollectionService(userId, collectionId);
    set((state) => ({
      collections: state.collections.filter(c => c.id !== collectionId)
    }));
  },

  addArticleToCollection: async (userId, collectionId, article) => {
    const collection = get().collections.find((c) => c.id === collectionId);
    if (!collection) return;

    // Check if article is already in the collection (local check)
    if (collection.articles.some((a) => a.id === article.id)) return;

    try {
      // 1. Persist the article to Firestore first (so we have a record of it)
      const savedArticle = await addArticleService(userId, article);

      // 2. Link the new Firestore ID to the collection
      const newArticleIds = [...(collection.articleIds || []), savedArticle.id];
      await updateCollectionService(userId, collectionId, { articleIds: newArticleIds });

      // 3. Update local state
      set((state) => ({
        collections: state.collections.map((c) =>
          c.id === collectionId
            ? {
              ...c,
              articleIds: [...c.articleIds, savedArticle.id],
              articles: [...c.articles, { ...article, id: savedArticle.id }],
            }
            : c
        ),
      }));
    } catch (e) {
      console.error("Failed to add article to collection:", e);
    }
  },

  removeArticleFromCollection: async (userId, collectionId, articleId) => {
    const collection = get().collections.find((c) => c.id === collectionId);
    if (!collection) return;

    try {
      const newArticleIds = (collection.articleIds || []).filter((id) => id !== articleId);
      await updateCollectionService(userId, collectionId, { articleIds: newArticleIds });

      set((state) => ({
        collections: state.collections.map((c) =>
          c.id === collectionId
            ? {
              ...c,
              articleIds: c.articleIds.filter((id) => id !== articleId),
              articles: c.articles.filter((a) => a.id !== articleId),
            }
            : c
        ),
      }));
    } catch (e) {
      console.error("Failed to remove article", e);
    }
  },

  setRelatedWorksContext: (ctx) => set({ relatedWorksContext: ctx }),
  triggerRelatedWorks: (title, doi, collectionId) =>
    set({ relatedWorksContext: { title, doi, collectionId } }),

  addChatMessage: async (userId, collectionId, message) => {
    const collection = get().collections.find((c) => c.id === collectionId);
    if (!collection) return;

    // Optimistic update
    set((state) => ({
      collections: state.collections.map((c) =>
        c.id === collectionId
          ? { ...c, chatHistory: [...c.chatHistory, message] }
          : c
      ),
    }));

    // Persist to Firestore
    try {
      const newChatHistory = [...collection.chatHistory, message];
      await updateCollectionService(userId, collectionId, { chatHistory: newChatHistory });
    } catch (error) {
      console.error("Failed to persist chat message", error);
    }
  },

  clearChatHistory: async (userId, collectionId) => {
    const collection = get().collections.find((c) => c.id === collectionId);
    if (!collection) return;

    // Optimistic update
    set((state) => ({
      collections: state.collections.map((c) =>
        c.id === collectionId
          ? { ...c, chatHistory: [] }
          : c
      ),
    }));

    // Persist to Firestore
    try {
      await updateCollectionService(userId, collectionId, { chatHistory: [] });
    } catch (error) {
      console.error("Failed to clear chat history", error);
    }
  },
}));
