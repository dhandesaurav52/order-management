"use client";

import { useEffect, useState } from "react";
import type { DashboardMetrics, TradingSignal } from "@signalx-pro/shared";
import { Megaphone } from "lucide-react";
import { AdminSignalForm } from "@/components/admin/admin-signal-form";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { formatRelative } from "@/lib/utils";

type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  plan: string;
  status: string;
  lastSeenAt?: string | null;
};

type PairAnalytics = {
  pair: string;
  total: number;
  wins: number;
  losses: number;
  premium: number;
  winRate: number;
};

export default function AdminPage() {
  const { token, user } = useApp();
  const [overview, setOverview] = useState<DashboardMetrics | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [signals, setSignals] = useState<TradingSignal[]>([]);
  const [analytics, setAnalytics] = useState<PairAnalytics[]>([]);
  const [broadcast, setBroadcast] = useState({ title: "", message: "", premiumOnly: false });

  function loadAdmin() {
    if (!token) return;

    Promise.all([
      apiFetch<DashboardMetrics>("/admin/overview", { token }),
      apiFetch<AdminUser[]>("/admin/users", { token }),
      apiFetch<TradingSignal[]>("/admin/signals", { token }),
      apiFetch<PairAnalytics[]>("/admin/analytics", { token }),
    ]).then(([overviewData, usersData, signalsData, analyticsData]) => {
      setOverview(overviewData);
      setUsers(usersData);
      setSignals(signalsData);
      setAnalytics(analyticsData);
    });
  }

  useEffect(() => {
    loadAdmin();
  }, [token]);

  async function sendBroadcast(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    await apiFetch("/admin/broadcast", {
      method: "POST",
      token,
      body: JSON.stringify(broadcast),
    });
    setBroadcast({ title: "", message: "", premiumOnly: false });
  }

  if (user?.role !== "ADMIN") {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <Card>
          <div className="text-2xl font-semibold text-white">Admin access required.</div>
          <div className="mt-2 text-sm text-slate-400">Log in with the seeded admin account to manage SignalX Pro.</div>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Users", value: overview?.userCount ?? 0 },
          { label: "Active", value: overview?.activeUsers ?? 0 },
          { label: "Signals", value: overview?.signalsSent ?? 0 },
          { label: "Revenue", value: overview?.revenue ?? 0 },
        ].map((item) => (
          <Card key={item.label}>
            <div className="text-xs uppercase tracking-[0.28em] text-slate-500">{item.label}</div>
            <div className="mt-2 text-3xl font-semibold text-white">{item.value}</div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <AdminSignalForm onCreated={() => loadAdmin()} />
        <Card>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
            <Megaphone size={14} />
            Broadcast Center
          </div>
          <form className="mt-4 grid gap-3" onSubmit={sendBroadcast}>
            <Input
              placeholder="Broadcast title"
              value={broadcast.title}
              onChange={(event) => setBroadcast((current) => ({ ...current, title: event.target.value }))}
            />
            <Input
              placeholder="Broadcast message"
              value={broadcast.message}
              onChange={(event) => setBroadcast((current) => ({ ...current, message: event.target.value }))}
            />
            <label className="flex h-11 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={broadcast.premiumOnly}
                onChange={(event) => setBroadcast((current) => ({ ...current, premiumOnly: event.target.checked }))}
              />
              Premium users only
            </label>
            <Button type="submit">Send Broadcast</Button>
          </form>
          <div className="mt-5 text-xs uppercase tracking-[0.28em] text-slate-500">Pair performance</div>
          <div className="mt-3 space-y-2">
            {analytics.map((entry) => (
              <div key={entry.pair} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-medium text-white">{entry.pair}</div>
                  <Badge className="border-white/10 bg-white/5 text-slate-300">{entry.winRate}% win rate</Badge>
                </div>
                <div className="mt-2 text-sm text-slate-400">
                  {entry.total} total • {entry.wins} wins • {entry.losses} losses • {entry.premium} premium
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card>
          <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Recent Signals</div>
          <div className="mt-4 space-y-3">
            {signals.slice(0, 8).map((signal) => (
              <div key={signal.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-white">
                      {signal.pair} {signal.type}
                    </div>
                    <div className="mt-1 text-sm text-slate-400">{formatRelative(signal.publishedAt ?? signal.createdAt)}</div>
                  </div>
                  <Badge className="border-white/10 bg-white/5 text-slate-300">{signal.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="text-xs uppercase tracking-[0.28em] text-slate-500">User Activity</div>
          <div className="mt-4 space-y-3">
            {users.slice(0, 10).map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div>
                  <div className="font-medium text-white">{entry.fullName}</div>
                  <div className="mt-1 text-sm text-slate-400">
                    {entry.email} • {entry.plan}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-300">{entry.status}</div>
                  <div className="mt-1 text-xs text-slate-500">{entry.lastSeenAt ? formatRelative(entry.lastSeenAt) : "No activity"}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </main>
  );
}
