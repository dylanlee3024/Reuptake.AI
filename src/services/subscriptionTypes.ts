// Subscription types for Stripe integration

export type SubscriptionPlan = 'free' | 'researcher' | 'institution';
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'none';

export interface SubscriptionInfo {
    plan: SubscriptionPlan;
    status: SubscriptionStatus;
    usage: {
        totalChatsCreated: number;
        promptsUsedToday: number;
        lastPromptReset: string;
    };
    limits: {
        promptsPerDay: number;
        maxFreeChats: number | null;
    };
    canChat: boolean;
    reason: string;
    currentPeriodEnd: string | null;
}

export const PLAN_DETAILS = {
    free: {
        name: 'Free Trial',
        price: 0,
        features: [
            '3 research chats',
            'Access to all journal databases',
            'AI-powered analysis',
        ],
    },
    researcher: {
        name: 'Researcher',
        price: 25,
        features: [
            '50 prompts per day',
            'Access to all journal databases',
            'Deep research analysis',
            'Save & pin chat sessions',
            'Export summaries',
        ],
    },
    institution: {
        name: 'Institution',
        price: 200,
        features: [
            'Unlimited prompts',
            'Access to all journal databases',
            'Deep research analysis',
            'Save & pin chat sessions',
            'Export summaries',
            'Priority support',
            'Team usage analytics',
        ],
    },
} as const;
