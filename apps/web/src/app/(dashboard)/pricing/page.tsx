"use client";

import { useEffect, useState } from "react";
import type { LeaderboardEntry, SubscriptionPlanCard } from "@signalx-pro/shared";
import { Crown, Gift, Trophy } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { demoLeaderboard } from "@/lib/demo-data";

type SubscriptionInfo = {
  id: string;
  plan: string;
  status: string;
  renewsAt?: string | null;
};

type PaymentRecord = {
  id: string;
  plan: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: string;
};

export default function PricingPage() {
  const { token, user, refreshUser } = useApp();
  const [plans, setPlans] = useState<SubscriptionPlanCard[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(demoLeaderboard);
  const [referralData, setReferralData] = useState<{ referralCode: string; totalReferrals: number } | null>(null);
  const [provider, setProvider] = useState<"STRIPE" | "RAZORPAY">("STRIPE");

  useEffect(() => {
    Promise.all([
      apiFetch<SubscriptionPlanCard[]>("/subscriptions/plans"),
      token ? apiFetch<SubscriptionInfo>("/subscriptions/me", { token }) : Promise.resolve(null),
      token ? apiFetch<PaymentRecord[]>("/subscriptions/payments", { token }) : Promise.resolve([]),
      apiFetch<LeaderboardEntry[]>("/content/leaderboard"),
      token ? apiFetch<{ referralCode: string; totalReferrals: number }>("/users/referrals", { token }) : Promise.resolve(null),
    ])
      .then(([planData, subscriptionData, paymentData, leaderboardData, referral]) => {
        setPlans(planData);
        setSubscription(subscriptionData);
        setPayments(paymentData);
        setLeaderboard(leaderboardData);
        setReferralData(referral);
      })
      .catch(() => undefined);
  }, [token]);

  async function handleCheckout(plan: string) {
    if (!token || plan === "FREE") return;

    const checkout = await apiFetch<{
      paymentId: string;
      checkoutUrl?: string;
      mocked?: boolean;
    }>("/subscriptions/checkout", {
      method: "POST",
      token,
      body: JSON.stringify({ plan, provider }),
    });

    if (checkout.mocked) {
      await apiFetch("/subscriptions/confirm", {
        method: "POST",
        token,
        body: JSON.stringify({ paymentId: checkout.paymentId }),
      });
      await refreshUser();
      const refreshedSubscription = await apiFetch<SubscriptionInfo>("/subscriptions/me", { token });
      setSubscription(refreshedSubscription);
      return;
    }

    if (checkout.checkoutUrl) {
      window.location.href = checkout.checkoutUrl;
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
            <Crown size={14} />
            Subscription Plans
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {plans.map((plan) => (
              <div key={plan.id} className="rounded-[28px] border border-white/10 bg-white/5 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xl font-semibold text-white">{plan.name}</div>
                  {user?.subscriptionPlan === plan.id ? (
                    <Badge className="border-cyan-400/20 bg-cyan-400/10 text-cyan-100">Current</Badge>
                  ) : null}
                </div>
                <div className="mt-3 text-3xl font-semibold text-white">
                  ${plan.priceUsd}
                  <span className="ml-2 text-sm text-slate-500">/ month</span>
                </div>
                <div className="mt-1 text-sm text-slate-400">INR {plan.priceInr}</div>
                <p className="mt-3 text-sm leading-6 text-slate-400">{plan.description}</p>
                <div className="mt-4 space-y-2">
                  {plan.features.map((feature) => (
                    <div key={feature} className="text-sm text-slate-300">
                      • {feature}
                    </div>
                  ))}
                </div>
                <Button className="mt-5 w-full" onClick={() => handleCheckout(plan.id)} disabled={!token || plan.id === "FREE"}>
                  {plan.id === "FREE" ? "Included" : `Upgrade via ${provider}`}
                </Button>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-3">
            <span className="text-sm text-slate-400">Checkout provider</span>
            <select
              className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
              value={provider}
              onChange={(event) => setProvider(event.target.value as "STRIPE" | "RAZORPAY")}
            >
              <option value="STRIPE">Stripe</option>
              <option value="RAZORPAY">Razorpay</option>
            </select>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Subscription</div>
            <div className="mt-2 text-2xl font-semibold text-white">{subscription?.plan ?? user?.subscriptionPlan ?? "FREE"}</div>
            <div className="mt-1 text-sm text-slate-400">Status: {subscription?.status ?? "INACTIVE"}</div>
          </Card>
          <Card>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
              <Gift size={14} />
              Referral Program
            </div>
            <div className="mt-3 text-sm text-slate-400">Share your code and grow your trading network.</div>
            <div className="mt-4 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4">
              <div className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">Your code</div>
              <div className="mt-1 text-2xl font-semibold text-cyan-100">{referralData?.referralCode ?? user?.referralCode ?? "SIGNALX"}</div>
              <div className="mt-2 text-sm text-cyan-50/80">Total referrals: {referralData?.totalReferrals ?? 0}</div>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.75fr_1.25fr]">
        <Card>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
            <Trophy size={14} />
            Leaderboard
          </div>
          <div className="mt-4 space-y-3">
            {leaderboard.slice(0, 6).map((entry) => (
              <div key={entry.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3">
                <div>
                  <div className="font-medium text-white">
                    #{entry.rank} {entry.username}
                  </div>
                  <div className="mt-1 text-sm text-slate-400">Streak {entry.streak}</div>
                </div>
                <div className="text-lg font-semibold text-cyan-100">{entry.score}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Payment History</div>
          <div className="mt-4 space-y-3">
            {payments.length ? (
              payments.map((payment) => (
                <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div>
                    <div className="font-medium text-white">{payment.plan}</div>
                    <div className="mt-1 text-sm text-slate-400">{new Date(payment.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-slate-400">{payment.status}</div>
                    <div className="mt-1 text-lg font-semibold text-white">
                      {payment.amount} {payment.currency}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-400">
                No payments yet. Upgrade a plan to activate your premium history.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

