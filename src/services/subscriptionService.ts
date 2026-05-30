import type { SubscriptionInfo } from './subscriptionTypes';

const API_BASE = '/api/stripe';

const DEFAULT_SUBSCRIPTION: SubscriptionInfo = {
    plan: 'free',
    status: 'none',
    usage: {
        totalChatsCreated: 0,
        promptsUsedToday: 0,
        lastPromptReset: new Date().toISOString(),
    },
    limits: {
        promptsPerDay: 3,
        maxFreeChats: 3,
    },
    canChat: true,
    reason: '',
    currentPeriodEnd: null,
};

async function parseJsonResponse(res: Response): Promise<any> {
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
        const text = await res.text();
        throw new Error(`Expected JSON response but received: ${text.slice(0, 80)}`);
    }
    return res.json();
}

export async function getSubscriptionStatus(userId: string): Promise<SubscriptionInfo> {
    try {
        const res = await fetch(`${API_BASE}/subscription-status/${userId}`);
        if (!res.ok) {
            const err = await parseJsonResponse(res).catch(() => ({ error: 'Unknown error' }));
            throw new Error(err.error || `HTTP ${res.status}`);
        }
        return await parseJsonResponse(res);
    } catch (error) {
        console.warn('Subscription backend unavailable; using free plan defaults.', error);
        return DEFAULT_SUBSCRIPTION;
    }
}

export async function createCheckoutSession(
    userId: string,
    email: string,
    priceId: string
): Promise<string> {
    const res = await fetch(`${API_BASE}/create-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, email, priceId }),
    });
    if (!res.ok) {
        const err = await parseJsonResponse(res).catch(() => ({ error: 'Unknown error' }));
        throw new Error(err.error || `HTTP ${res.status}`);
    }
    const data = await parseJsonResponse(res);
    return data.url;
}

export async function createPortalSession(userId: string): Promise<string> {
    const res = await fetch(`${API_BASE}/create-portal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
    });
    if (!res.ok) {
        const err = await parseJsonResponse(res).catch(() => ({ error: 'Unknown error' }));
        throw new Error(err.error || `HTTP ${res.status}`);
    }
    const data = await parseJsonResponse(res);
    return data.url;
}

export async function incrementUsage(
    userId: string,
    isNewChat: boolean
): Promise<{ promptsUsedToday: number; totalChatsCreated: number }> {
    const res = await fetch(`${API_BASE}/increment-usage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, isNewChat }),
    });
    if (!res.ok) {
        const err = await parseJsonResponse(res).catch(() => ({ error: 'Unknown error' }));
        throw new Error(err.error || `HTTP ${res.status}`);
    }
    return await parseJsonResponse(res);
}
