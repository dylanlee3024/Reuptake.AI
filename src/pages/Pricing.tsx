import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/stores/subscriptionStore";
import { createCheckoutSession } from "@/services/subscriptionService";
import { PLAN_DETAILS } from "@/services/subscriptionTypes";
import type { SubscriptionPlan } from "@/services/subscriptionTypes";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Sparkles, Building2, Zap, ArrowLeft, Loader2, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

// Placeholder price IDs — replace with your real Stripe Price IDs
const PRICE_IDS: Record<string, string> = {
    researcher: import.meta.env.VITE_STRIPE_PRICE_RESEARCHER || "price_RESEARCHER_PLACEHOLDER",
    institution: import.meta.env.VITE_STRIPE_PRICE_INSTITUTION || "price_INSTITUTION_PLACEHOLDER",
};

const PLAN_ICONS: Record<string, React.ReactNode> = {
    free: <Zap className="h-6 w-6" />,
    researcher: <Sparkles className="h-6 w-6" />,
    institution: <Building2 className="h-6 w-6" />,
};

const PLAN_COLORS: Record<string, string> = {
    free: "from-zinc-500/20 to-zinc-600/10 border-zinc-500/30",
    researcher: "from-blue-500/20 to-indigo-600/10 border-blue-500/30",
    institution: "from-amber-500/20 to-orange-600/10 border-amber-500/30",
};

const PLAN_ACCENT: Record<string, string> = {
    free: "text-zinc-400",
    researcher: "text-blue-400",
    institution: "text-amber-400",
};

export default function Pricing() {
    const { user } = useAuth();
    const { plan: currentPlan, fetchStatus, loading: subLoading } = useSubscription();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

    const status = searchParams.get("status");

    useEffect(() => {
        if (user?.id) {
            fetchStatus(user.id);
        }
    }, [user?.id, fetchStatus]);

    // Show toast on return from Stripe
    useEffect(() => {
        if (status === "success") {
            toast.success("Subscription activated! Welcome aboard.", {
                duration: 5000,
            });
            // Refresh subscription status
            if (user?.id) {
                setTimeout(() => fetchStatus(user.id), 2000);
            }
        } else if (status === "canceled") {
            toast.info("Checkout canceled. No charges were made.");
        }
    }, [status]);

    const handleSubscribe = async (planKey: string) => {
        if (!user?.id || !user?.email) {
            toast.error("You must be logged in to subscribe.");
            return;
        }

        const priceId = PRICE_IDS[planKey];
        if (!priceId || priceId.includes("PLACEHOLDER")) {
            toast.error("Stripe is not fully configured yet. Please contact support.");
            return;
        }

        setCheckoutLoading(planKey);
        try {
            const url = await createCheckoutSession(user.id, user.email, priceId);
            window.location.href = url;
        } catch (error) {
            console.error("Checkout error:", error);
            toast.error(error instanceof Error ? error.message : "Failed to start checkout");
            setCheckoutLoading(null);
        }
    };

    const plans = (Object.entries(PLAN_DETAILS) as [string, typeof PLAN_DETAILS[keyof typeof PLAN_DETAILS]][]);

    return (
        <div className="min-h-[calc(100vh-3.5rem)] bg-background">
            <div className="max-w-5xl mx-auto px-4 py-12">
                <div className="mb-6 flex justify-start">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground"
                        onClick={() => navigate(-1)}
                    >
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        Back
                    </Button>
                </div>

                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-3xl font-bold mb-3">
                        Choose Your Research Plan
                    </h1>
                    <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                        Unlock the full power of AI-driven medical research with a plan that fits your needs.
                    </p>
                </div>

                {/* Success/Cancel Banner */}
                {status === "success" && (
                    <div className="mb-8 p-4 rounded-lg bg-green-500/10 border border-green-500/30 flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
                        <div>
                            <p className="font-medium text-green-500">Subscription Activated!</p>
                            <p className="text-sm text-muted-foreground">Your account has been upgraded. Enjoy your new plan!</p>
                        </div>
                    </div>
                )}
                {status === "canceled" && (
                    <div className="mb-8 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-center gap-3">
                        <XCircle className="h-5 w-5 text-orange-500 shrink-0" />
                        <div>
                            <p className="font-medium text-orange-500">Checkout Canceled</p>
                            <p className="text-sm text-muted-foreground">No charges were made. You can try again anytime.</p>
                        </div>
                    </div>
                )}

                {/* Pricing Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {plans.map(([key, details]) => {
                        const isCurrentPlan = currentPlan === key;
                        const isPaid = key !== "free";
                        const isPopular = key === "researcher";

                        return (
                            <div
                                key={key}
                                className={`
                                    relative rounded-2xl border p-6 bg-gradient-to-b transition-all duration-300
                                    ${PLAN_COLORS[key]}
                                    ${isCurrentPlan ? "ring-2 ring-primary shadow-lg shadow-primary/10" : "hover:shadow-md"}
                                    ${isPopular ? "md:-mt-2 md:mb-[-8px]" : ""}
                                `}
                            >
                                {isPopular && (
                                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-500 text-white px-3">
                                        Most Popular
                                    </Badge>
                                )}
                                {isCurrentPlan && (
                                    <Badge variant="outline" className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 border-primary bg-background text-primary px-3">
                                        Current Plan
                                    </Badge>
                                )}

                                <div className="mb-6">
                                    <div className={`mb-3 ${PLAN_ACCENT[key]}`}>
                                        {PLAN_ICONS[key]}
                                    </div>
                                    <h3 className="text-xl font-bold">{details.name}</h3>
                                    <div className="mt-2 flex items-baseline gap-1">
                                        <span className="text-3xl font-bold">
                                            ${details.price}
                                        </span>
                                        {details.price > 0 && (
                                            <span className="text-muted-foreground text-sm">/month</span>
                                        )}
                                        {details.price === 0 && (
                                            <span className="text-muted-foreground text-sm">forever</span>
                                        )}
                                    </div>
                                </div>

                                <ul className="space-y-3 mb-8">
                                    {details.features.map((feature, i) => (
                                        <li key={i} className="flex items-start gap-2 text-sm">
                                            <Check className={`h-4 w-4 mt-0.5 shrink-0 ${PLAN_ACCENT[key]}`} />
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="mt-auto">
                                    {isCurrentPlan ? (
                                        <Button disabled variant="outline" className="w-full">
                                            Current Plan
                                        </Button>
                                    ) : isPaid ? (
                                        <Button
                                            className="w-full"
                                            variant={isPopular ? "default" : "outline"}
                                            disabled={!!checkoutLoading || subLoading}
                                            onClick={() => handleSubscribe(key)}
                                        >
                                            {checkoutLoading === key ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                    Redirecting...
                                                </>
                                            ) : (
                                                `Subscribe — $${details.price}/mo`
                                            )}
                                        </Button>
                                    ) : (
                                        <Button disabled variant="ghost" className="w-full text-muted-foreground">
                                            Free Forever
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* FAQ / Fine print */}
                <div className="mt-12 text-center text-xs text-muted-foreground space-y-1">
                    <p>All plans include access to PubMed, Europe PMC, OpenAlex, CORE, and more.</p>
                    <p>Cancel anytime from your account settings. No long-term commitment required.</p>
                    <p>Payments processed securely by Stripe.</p>
                </div>
            </div>
        </div>
    );
}
