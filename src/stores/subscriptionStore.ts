import { create } from 'zustand';
import type { SubscriptionPlan, SubscriptionStatus } from '@/services/subscriptionTypes';
import {
    getSubscriptionStatus,
    incrementUsage as incrementUsageApi,
} from '@/services/subscriptionService';

interface SubscriptionState {
    // Data
    plan: SubscriptionPlan;
    status: SubscriptionStatus;
    totalChatsCreated: number;
    promptsUsedToday: number;
    promptsPerDay: number;
    maxFreeChats: number | null;
    canChat: boolean;
    reason: string;
    currentPeriodEnd: string | null;
    loading: boolean;
    error: string | null;

    // Actions
    fetchStatus: (userId: string) => Promise<void>;
    incrementUsage: (userId: string, isNewChat: boolean) => Promise<void>;
    reset: () => void;
}

const DEFAULT_STATE = {
    plan: 'free' as SubscriptionPlan,
    status: 'none' as SubscriptionStatus,
    totalChatsCreated: 0,
    promptsUsedToday: 0,
    promptsPerDay: 3,
    maxFreeChats: 3,
    canChat: true,
    reason: '',
    currentPeriodEnd: null,
    loading: false,
    error: null,
};

function computeUsageGate(
    plan: SubscriptionPlan,
    totalChatsCreated: number,
    maxFreeChats: number | null,
    promptsUsedToday: number,
    promptsPerDay: number
): { canChat: boolean; reason: string } {
    if (plan === 'institution') {
        return { canChat: true, reason: '' };
    }

    if (maxFreeChats !== null && totalChatsCreated >= maxFreeChats) {
        return {
            canChat: false,
            reason: `You have used all ${maxFreeChats} free chats. Upgrade to continue.`,
        };
    }

    if (promptsPerDay > 0 && promptsUsedToday >= promptsPerDay) {
        return {
            canChat: false,
            reason: `You have reached today's prompt limit (${promptsUsedToday}/${promptsPerDay}).`,
        };
    }

    return { canChat: true, reason: '' };
}

export const useSubscription = create<SubscriptionState>((set, get) => ({
    ...DEFAULT_STATE,

    fetchStatus: async (userId: string) => {
        set({ loading: true, error: null });
        try {
            const info = await getSubscriptionStatus(userId);
            const usageGate = computeUsageGate(
                info.plan,
                info.usage.totalChatsCreated,
                info.limits.maxFreeChats,
                info.usage.promptsUsedToday,
                info.limits.promptsPerDay
            );
            set({
                plan: info.plan,
                status: info.status,
                totalChatsCreated: info.usage.totalChatsCreated,
                promptsUsedToday: info.usage.promptsUsedToday,
                promptsPerDay: info.limits.promptsPerDay,
                maxFreeChats: info.limits.maxFreeChats,
                canChat: info.canChat && usageGate.canChat,
                reason: info.reason || usageGate.reason,
                currentPeriodEnd: info.currentPeriodEnd,
                loading: false,
            });
        } catch (error) {
            console.error('Failed to fetch subscription status:', error);
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        }
    },

    incrementUsage: async (userId: string, isNewChat: boolean) => {
        // Optimistic update
        set((state) => {
            const nextPromptsUsedToday = state.promptsUsedToday + 1;
            const nextTotalChats = isNewChat ? state.totalChatsCreated + 1 : state.totalChatsCreated;
            const usageGate = computeUsageGate(
                state.plan,
                nextTotalChats,
                state.maxFreeChats,
                nextPromptsUsedToday,
                state.promptsPerDay
            );
            return {
                promptsUsedToday: nextPromptsUsedToday,
                totalChatsCreated: nextTotalChats,
                canChat: usageGate.canChat,
                reason: usageGate.reason,
            };
        });

        try {
            const result = await incrementUsageApi(userId, isNewChat);
            // Sync with server's authoritative count
            set((state) => {
                const usageGate = computeUsageGate(
                    state.plan,
                    result.totalChatsCreated,
                    state.maxFreeChats,
                    result.promptsUsedToday,
                    state.promptsPerDay
                );
                return {
                    promptsUsedToday: result.promptsUsedToday,
                    totalChatsCreated: result.totalChatsCreated,
                    canChat: usageGate.canChat,
                    reason: usageGate.reason,
                };
            });
        } catch (error) {
            console.error('Failed to increment usage:', error);
            // Keep optimistic counts when the subscription backend is unavailable.
        }
    },

    reset: () => set(DEFAULT_STATE),
}));
