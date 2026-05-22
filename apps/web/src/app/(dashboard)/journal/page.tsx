"use client";

import { useEffect, useMemo, useState } from "react";
import type { JournalEntry } from "@signalx-pro/shared";
import { BarChart3 } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { demoJournal } from "@/lib/demo-data";
import { formatRelative } from "@/lib/utils";

export default function JournalPage() {
  const { token } = useApp();
  const [entries, setEntries] = useState<JournalEntry[]>(demoJournal);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    pair: "EURUSD",
    direction: "BUY",
    entryPrice: "",
    exitPrice: "",
    pnl: "",
    notes: "",
  });

  useEffect(() => {
    if (!token) return;
    apiFetch<JournalEntry[]>("/users/journal", { token })
      .then(setEntries)
      .catch(() => setEntries(demoJournal));
  }, [token]);

  const totals = useMemo(() => {
    const totalPnl = entries.reduce((sum, entry) => sum + entry.pnl, 0);
    const wins = entries.filter((entry) => entry.pnl > 0).length;
    return { totalPnl, wins };
  }, [entries]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setSaving(true);

    try {
      const created = await apiFetch<JournalEntry>("/users/journal", {
        method: "POST",
        token,
        body: JSON.stringify({
          ...form,
          entryPrice: Number(form.entryPrice),
          exitPrice: Number(form.exitPrice),
          pnl: Number(form.pnl),
        }),
      });
      setEntries((current) => [created, ...current]);
      setForm({
        pair: "EURUSD",
        direction: "BUY",
        entryPrice: "",
        exitPrice: "",
        pnl: "",
        notes: "",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr]">
      <Card>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
          <BarChart3 size={14} />
          Trading Journal
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Total PnL</div>
            <div className="mt-1 text-2xl font-semibold text-white">{totals.totalPnl}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Winning Trades</div>
            <div className="mt-1 text-2xl font-semibold text-white">{totals.wins}</div>
          </div>
        </div>
        <form className="mt-5 grid gap-3" onSubmit={handleSubmit}>
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
            value={form.pair}
            onChange={(event) => setForm((current) => ({ ...current, pair: event.target.value }))}
          >
            <option value="EURUSD">EURUSD</option>
            <option value="GBPUSD">GBPUSD</option>
            <option value="XAUUSD">XAUUSD</option>
            <option value="BTCUSD">BTCUSD</option>
          </select>
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
            value={form.direction}
            onChange={(event) => setForm((current) => ({ ...current, direction: event.target.value }))}
          >
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
          </select>
          <Input
            placeholder="Entry price"
            value={form.entryPrice}
            onChange={(event) => setForm((current) => ({ ...current, entryPrice: event.target.value }))}
          />
          <Input
            placeholder="Exit price"
            value={form.exitPrice}
            onChange={(event) => setForm((current) => ({ ...current, exitPrice: event.target.value }))}
          />
          <Input placeholder="PnL" value={form.pnl} onChange={(event) => setForm((current) => ({ ...current, pnl: event.target.value }))} />
          <Textarea
            placeholder="Execution notes"
            value={form.notes}
            onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
          />
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Add Journal Entry"}
          </Button>
        </form>
      </Card>

      <Card>
        <div className="text-xs uppercase tracking-[0.28em] text-slate-500">History</div>
        <div className="mt-4 space-y-3">
          {entries.map((entry) => (
            <div key={entry.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold text-white">
                    {entry.pair} {entry.direction}
                  </div>
                  <div className="mt-1 text-sm text-slate-400">{formatRelative(entry.createdAt)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs uppercase tracking-[0.28em] text-slate-500">PnL</div>
                  <div className={`mt-1 text-lg font-semibold ${entry.pnl >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{entry.pnl}</div>
                </div>
              </div>
              <div className="mt-3 text-sm text-slate-300">
                Entry {entry.entryPrice} • Exit {entry.exitPrice}
              </div>
              <div className="mt-2 text-sm leading-6 text-slate-400">{entry.notes}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

