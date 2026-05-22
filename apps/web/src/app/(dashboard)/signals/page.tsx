"use client";

import { useEffect, useMemo, useState } from "react";
import type { TradingSignal } from "@signalx-pro/shared";
import { useApp } from "@/components/providers/app-provider";
import { LiveTicker } from "@/components/signal/live-ticker";
import { SignalCard } from "@/components/signal/signal-card";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { demoSignals } from "@/lib/demo-data";

export default function SignalsPage() {
  const { token, liveSignals } = useApp();
  const [pair, setPair] = useState("");
  const [status, setStatus] = useState("");
  const [signals, setSignals] = useState<TradingSignal[]>(demoSignals);
  const [error, setError] = useState<string | null>(null);

  function loadSignals() {
    const query = new URLSearchParams();
    if (pair) query.set("pair", pair);
    if (status) query.set("status", status);

    apiFetch<TradingSignal[]>(`/signals?${query.toString()}`, {
      token,
    })
      .then((data) => {
        setSignals(data);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load signals."));
  }

  useEffect(() => {
    loadSignals();
  }, [pair, status, token]);

  const merged = useMemo(() => {
    const seen = new Set<string>();
    return [...liveSignals, ...signals].filter((signal) => {
      if (seen.has(signal.id)) return false;
      seen.add(signal.id);
      return true;
    });
  }, [liveSignals, signals]);

  async function toggleLike(signal: TradingSignal) {
    if (!token) return;
    await apiFetch(`/signals/${signal.id}/like`, { method: "POST", token });
    loadSignals();
  }

  async function toggleBookmark(signal: TradingSignal) {
    if (!token) return;
    await apiFetch(`/signals/${signal.id}/bookmark`, { method: "POST", token });
    loadSignals();
  }

  return (
    <div className="space-y-6">
      <LiveTicker />
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
            value={pair}
            onChange={(event) => setPair(event.target.value)}
          >
            <option value="">All pairs</option>
            <option value="XAUUSD">XAUUSD</option>
            <option value="EURUSD">EURUSD</option>
            <option value="GBPUSD">GBPUSD</option>
            <option value="BTCUSD">BTCUSD</option>
          </select>
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="RUNNING">Running</option>
            <option value="HIT_TP">Hit TP</option>
            <option value="HIT_SL">Hit SL</option>
          </select>
          {error ? <div className="text-sm text-rose-300">{error}</div> : null}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {merged.map((signal) => (
          <SignalCard
            key={signal.id}
            signal={signal}
            onLike={toggleLike}
            onBookmark={toggleBookmark}
          />
        ))}
      </div>
    </div>
  );
}

