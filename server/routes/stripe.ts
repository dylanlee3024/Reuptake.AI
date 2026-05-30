import { Router, Request, Response } from 'express';
import Stripe from 'stripe';
import { config } from '../config/env';
import { adminDb } from '../config/firebaseAdmin';

const router = Router();

// Helper to safely get origin from request
function getOrigin(req: Request): string {
    const origin = req.headers.origin;
    if (Array.isArray(origin)) return origin[0] || 'http://localhost:8080';
    return origin || 'http://localhost:8080';
}

// --- Stripe client ---
const stripe = new Stripe(config.stripeSecretKey || '', {
    apiVersion: '2026-01-28.clover',
});

// --- Plan constants ---
const PLAN_CONFIG = {
    free: { promptsPerDay: 3, maxFreeChats: 3, label: 'Free' },
    researcher: { promptsPerDay: 50, label: 'Researcher' },
    institution: { promptsPerDay: -1, label: 'Institution' }, // -1 = unlimited
};

// --- Helper: get or create user subscription data ---
async function getUserSubscription(userId: string) {
    const userRef = adminDb.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        return null;
    }

    const data = userDoc.data()!;

    // Initialize subscription & usage if missing
    if (!data.subscription) {
        const defaults = {
            subscription: {
                plan: 'free',
                stripeCustomerId: null,
                stripeSubscriptionId: null,
                status: 'none',
                currentPeriodEnd: null,
            },
            usage: {
                totalChatsCreated: 0,
                promptsUsedToday: 0,
                lastPromptReset: new Date().toISOString().split('T')[0],
            },
        };
        await userRef.update(defaults);
        return { ...data, ...defaults };
    }

    return data;
}

// --- Helper: reset daily prompts if needed ---
function resetDailyIfNeeded(usage: any): any {
    const today = new Date().toISOString().split('T')[0];
    if (usage.lastPromptReset !== today) {
        return {
            ...usage,
            promptsUsedToday: 0,
            lastPromptReset: today,
        };
    }
    return usage;
}

// ============================================================
// POST /api/stripe/create-checkout
// Creates a Stripe Checkout Session for subscription
// ============================================================
router.post('/stripe/create-checkout', async (req: Request, res: Response) => {
    try {
        const { userId, email, priceId } = req.body;

        if (!userId || !email || !priceId) {
            res.status(400).json({ error: 'Missing userId, email, or priceId' });
            return;
        }

        if (!config.stripeSecretKey) {
            res.status(500).json({ error: 'Stripe is not configured' });
            return;
        }

        // Get or create Stripe customer
        const userData = await getUserSubscription(userId);
        let customerId = userData?.subscription?.stripeCustomerId;

        if (!customerId) {
            const customer = await stripe.customers.create({
                email,
                metadata: { firebaseUserId: userId },
            });
            customerId = customer.id;

            // Save customer ID
            await adminDb.collection('users').doc(userId).update({
                'subscription.stripeCustomerId': customerId,
            });
        }

        // Create checkout session
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            payment_method_types: ['card'],
            mode: 'subscription',
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${getOrigin(req)}/pricing?status=success`,
            cancel_url: `${getOrigin(req)}/pricing?status=canceled`,
            metadata: { firebaseUserId: userId },
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Stripe checkout error:', error);
        const message = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ error: message });
    }
});

// ============================================================
// POST /api/stripe/webhook
// Handles Stripe webhook events
// ============================================================
router.post('/stripe/webhook', async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string;

    if (!config.stripeWebhookSecret) {
        console.warn('⚠️  Stripe webhook secret not configured, skipping signature verification');
        res.status(400).json({ error: 'Webhook secret not configured' });
        return;
    }

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, config.stripeWebhookSecret);
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('Webhook signature verification failed:', message);
        res.status(400).json({ error: `Webhook Error: ${message}` });
        return;
    }

    console.log(`📩 Stripe webhook received: ${event.type}`);

    try {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object as Stripe.Checkout.Session;
                const userId = session.metadata?.firebaseUserId;
                if (!userId) break;

                // Get subscription details
                const subscriptionId = session.subscription as string;
                const subscription = await stripe.subscriptions.retrieve(subscriptionId);
                const priceId = subscription.items.data[0]?.price.id;

                // Determine plan from price ID
                let plan = 'free';
                if (priceId === config.stripePriceResearcher) {
                    plan = 'researcher';
                } else if (priceId === config.stripePriceInstitution) {
                    plan = 'institution';
                }

                const itemPeriodEnd = subscription.items.data[0]?.current_period_end;
                await adminDb.collection('users').doc(userId).update({
                    'subscription.plan': plan,
                    'subscription.stripeSubscriptionId': subscriptionId,
                    'subscription.status': 'active',
                    'subscription.currentPeriodEnd': itemPeriodEnd ? new Date(itemPeriodEnd * 1000) : null,
                });

                console.log(`✅ User ${userId} subscribed to ${plan}`);
                break;
            }

            case 'customer.subscription.updated': {
                const subscription = event.data.object as Stripe.Subscription;
                const customerId = subscription.customer as string;

                // Find user by Stripe customer ID
                const usersSnapshot = await adminDb
                    .collection('users')
                    .where('subscription.stripeCustomerId', '==', customerId)
                    .limit(1)
                    .get();

                if (usersSnapshot.empty) break;

                const userDoc = usersSnapshot.docs[0];
                const priceId = subscription.items.data[0]?.price.id;

                let plan = 'free';
                if (priceId === config.stripePriceResearcher) {
                    plan = 'researcher';
                } else if (priceId === config.stripePriceInstitution) {
                    plan = 'institution';
                }

                const status = subscription.status === 'active' ? 'active'
                    : subscription.status === 'past_due' ? 'past_due'
                        : 'canceled';

                const itemPeriodEnd = subscription.items.data[0]?.current_period_end;
                await userDoc.ref.update({
                    'subscription.plan': status === 'canceled' ? 'free' : plan,
                    'subscription.status': status,
                    'subscription.currentPeriodEnd': itemPeriodEnd ? new Date(itemPeriodEnd * 1000) : null,
                });

                console.log(`🔄 Subscription updated for user ${userDoc.id}: ${plan} (${status})`);
                break;
            }

            case 'customer.subscription.deleted': {
                const subscription = event.data.object as Stripe.Subscription;
                const customerId = subscription.customer as string;

                const usersSnapshot = await adminDb
                    .collection('users')
                    .where('subscription.stripeCustomerId', '==', customerId)
                    .limit(1)
                    .get();

                if (usersSnapshot.empty) break;

                const userDoc = usersSnapshot.docs[0];
                await userDoc.ref.update({
                    'subscription.plan': 'free',
                    'subscription.status': 'canceled',
                    'subscription.stripeSubscriptionId': null,
                    'subscription.currentPeriodEnd': null,
                });

                console.log(`❌ Subscription canceled for user ${userDoc.id}`);
                break;
            }
        }

        res.json({ received: true });
    } catch (error) {
        console.error('Webhook processing error:', error);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
});

// ============================================================
// GET /api/stripe/subscription-status/:userId
// Returns subscription + usage info for the frontend
// ============================================================
router.get('/stripe/subscription-status/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const userData = await getUserSubscription(userId);

        if (!userData) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        const subscription = userData.subscription || {
            plan: 'free',
            status: 'none',
            stripeCustomerId: null,
            stripeSubscriptionId: null,
            currentPeriodEnd: null,
        };

        let usage = userData.usage || {
            totalChatsCreated: 0,
            promptsUsedToday: 0,
            lastPromptReset: new Date().toISOString().split('T')[0],
        };

        // Reset daily prompts if needed
        usage = resetDailyIfNeeded(usage);

        // If we reset, persist it
        if (usage.lastPromptReset === new Date().toISOString().split('T')[0] &&
            userData.usage?.lastPromptReset !== usage.lastPromptReset) {
            await adminDb.collection('users').doc(userId).update({
                'usage.promptsUsedToday': 0,
                'usage.lastPromptReset': usage.lastPromptReset,
            });
        }

        const plan = subscription.plan || 'free';
        const planConfig = PLAN_CONFIG[plan as keyof typeof PLAN_CONFIG] || PLAN_CONFIG.free;

        // Compute whether user can chat
        let canChat = true;
        let reason = '';

        if (plan === 'free' && usage.totalChatsCreated >= PLAN_CONFIG.free.maxFreeChats) {
            canChat = false;
            reason = 'Free trial limit reached (3 chats). Please upgrade to continue.';
        } else if (plan === 'researcher' && usage.promptsUsedToday >= PLAN_CONFIG.researcher.promptsPerDay) {
            canChat = false;
            reason = 'Daily prompt limit reached (50/day). Resets at midnight.';
        }

        res.json({
            plan,
            status: subscription.status,
            usage: {
                totalChatsCreated: usage.totalChatsCreated,
                promptsUsedToday: usage.promptsUsedToday,
                lastPromptReset: usage.lastPromptReset,
            },
            limits: {
                promptsPerDay: planConfig.promptsPerDay,
                maxFreeChats: plan === 'free' ? PLAN_CONFIG.free.maxFreeChats : null,
            },
            canChat,
            reason,
            currentPeriodEnd: subscription.currentPeriodEnd,
        });
    } catch (error) {
        console.error('Subscription status error:', error);
        const message = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ error: message });
    }
});

// ============================================================
// POST /api/stripe/increment-usage
// Increments prompt count after a successful chat
// ============================================================
router.post('/stripe/increment-usage', async (req: Request, res: Response) => {
    try {
        const { userId, isNewChat } = req.body;

        if (!userId) {
            res.status(400).json({ error: 'Missing userId' });
            return;
        }

        const userRef = adminDb.collection('users').doc(userId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        const data = userDoc.data()!;
        let usage = data.usage || {
            totalChatsCreated: 0,
            promptsUsedToday: 0,
            lastPromptReset: new Date().toISOString().split('T')[0],
        };

        // Reset daily counter if needed
        usage = resetDailyIfNeeded(usage);

        // Increment counters
        const updates: any = {
            'usage.promptsUsedToday': usage.promptsUsedToday + 1,
            'usage.lastPromptReset': usage.lastPromptReset,
        };

        if (isNewChat) {
            updates['usage.totalChatsCreated'] = (usage.totalChatsCreated || 0) + 1;
        }

        await userRef.update(updates);

        res.json({
            promptsUsedToday: usage.promptsUsedToday + 1,
            totalChatsCreated: isNewChat ? (usage.totalChatsCreated || 0) + 1 : usage.totalChatsCreated,
        });
    } catch (error) {
        console.error('Increment usage error:', error);
        const message = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ error: message });
    }
});

// ============================================================
// POST /api/stripe/create-portal
// Creates a Stripe Customer Portal session
// ============================================================
router.post('/stripe/create-portal', async (req: Request, res: Response) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            res.status(400).json({ error: 'Missing userId' });
            return;
        }

        const userData = await getUserSubscription(userId);
        const customerId = userData?.subscription?.stripeCustomerId;

        if (!customerId) {
            res.status(400).json({ error: 'No Stripe customer found. Subscribe first.' });
            return;
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${getOrigin(req)}/settings`,
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Portal session error:', error);
        const message = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ error: message });
    }
});

export default router;
