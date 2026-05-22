"use client";

import { useMemo, useState } from "react";
import { type TradingSignal } from "@signalx-pro/shared";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/utils";

type AdminSignalFormProps = {
  onCreated?: (signal: TradingSignal) => void;
};

export function AdminSignalForm({ onCreated }: AdminSignalFormProps) {
  const { token, market } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({
    pair: "XAUUSD",
    customPair: "",
    type: "BUY",
    entryPrice: "",
    stopLoss: "",
    takeProfit1: "",
    takeProfit2: "",
    takeProfit3: "",
    confidence: "80",
    riskLevel: "MEDIUM",
    premiumOnly: false,
    notes: "",
    scheduledFor: "",
  });
  const [chartImage, setChartImage] = useState<File | null>(null);
  const [voiceNote, setVoiceNote] = useState<File | null>(null);

  const activePair = form.pair === "CUSTOM" ? form.customPair || "CUSTOM" : form.pair;
  const livePrice = useMemo(
    () => market.find((tick) => tick.pair === activePair)?.price ?? null,
    [activePair, market],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    setSubmitting(true);
    setMessage(null);

    try {
      const body = new FormData();
      body.set("pair", activePair);
      body.set("type", form.type);
      body.set("entryPrice", form.entryPrice);
      body.set("stopLoss", form.stopLoss);
      body.set("takeProfit1", form.takeProfit1);
      body.set("takeProfit2", form.takeProfit2);
      body.set("takeProfit3", form.takeProfit3);
      body.set("confidence", form.confidence);
      body.set("riskLevel", form.riskLevel);
      body.set("premiumOnly", String(form.premiumOnly));
      body.set("notes", form.notes);
      body.set("scheduledFor", form.scheduledFor);
      if (chartImage) body.set("chartImage", chartImage);
      if (voiceNote) body.set("voiceNote", voiceNote);

      const signal = await apiFetch<TradingSignal>("/admin/signals", {
        method: "POST",
        body,
        token,
      });

      setMessage("Signal submitted successfully.");
      onCreated?.(signal);
      setForm((current) => ({
        ...current,
        entryPrice: "",
        stopLoss: "",
        takeProfit1: "",
        takeProfit2: "",
        takeProfit3: "",
        notes: "",
        scheduledFor: "",
      }));
      setChartImage(null);
      setVoiceNote(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create signal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Admin Composer</div>
          <div className="mt-1 text-xl font-semibold text-white">Publish a trading signal</div>
        </div>
        <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-right">
          <div className="text-[11px] uppercase tracking-[0.28em] text-cyan-100/80">Live Price</div>
          <div className="mt-1 text-lg font-semibold text-cyan-100">
            {livePrice ? formatPrice(livePrice) : "Waiting"}
          </div>
        </div>
      </div>

      <form className="mt-5 grid gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
        <select
          className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
          value={form.pair}
          onChange={(event) => setForm((current) => ({ ...current, pair: event.target.value }))}
        >
          <option value="XAUUSD">XAUUSD</option>
          <option value="EURUSD">EURUSD</option>
          <option value="GBPUSD">GBPUSD</option>
          <option value="BTCUSD">BTCUSD</option>
          <option value="CUSTOM">Custom pair</option>
        </select>
        {form.pair === "CUSTOM" ? (
          <Input
            placeholder="Custom pair"
            value={form.customPair}
            onChange={(event) => setForm((current) => ({ ...current, customPair: event.target.value }))}
          />
        ) : (
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
            value={form.type}
            onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
          >
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
          </select>
        )}

        {form.pair !== "CUSTOM" ? null : (
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none md:col-span-2"
            value={form.type}
            onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
          >
            <option value="BUY">BUY</option>
            <option value="SELL">SELL</option>
          </select>
        )}

        <Input
          placeholder="Entry price"
          value={form.entryPrice}
          onChange={(event) => setForm((current) => ({ ...current, entryPrice: event.target.value }))}
        />
        <Input
          placeholder="Stop loss"
          value={form.stopLoss}
          onChange={(event) => setForm((current) => ({ ...current, stopLoss: event.target.value }))}
        />
        <Input
          placeholder="Take profit 1"
          value={form.takeProfit1}
          onChange={(event) => setForm((current) => ({ ...current, takeProfit1: event.target.value }))}
        />
        <Input
          placeholder="Take profit 2"
          value={form.takeProfit2}
          onChange={(event) => setForm((current) => ({ ...current, takeProfit2: event.target.value }))}
        />
        <Input
          placeholder="Take profit 3"
          value={form.takeProfit3}
          onChange={(event) => setForm((current) => ({ ...current, takeProfit3: event.target.value }))}
        />
        <Input
          placeholder="Confidence %"
          value={form.confidence}
          onChange={(event) => setForm((current) => ({ ...current, confidence: event.target.value }))}
        />
        <select
          className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
          value={form.riskLevel}
          onChange={(event) => setForm((current) => ({ ...current, riskLevel: event.target.value }))}
        >
          <option value="LOW">Low risk</option>
          <option value="MEDIUM">Medium risk</option>
          <option value="HIGH">High risk</option>
        </select>
        <Input
          type="datetime-local"
          value={form.scheduledFor}
          onChange={(event) => setForm((current) => ({ ...current, scheduledFor: event.target.value }))}
        />
        <label className="flex h-11 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={form.premiumOnly}
            onChange={(event) => setForm((current) => ({ ...current, premiumOnly: event.target.checked }))}
          />
          Premium only signal
        </label>
        <label className="flex h-11 items-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-300">
          <input type="file" accept="image/*" onChange={(event) => setChartImage(event.target.files?.[0] ?? null)} />
        </label>
        <label className="flex h-11 items-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-300">
          <input type="file" accept="audio/*" onChange={(event) => setVoiceNote(event.target.files?.[0] ?? null)} />
        </label>
        <Textarea
          className="md:col-span-2"
          placeholder="Trade thesis, session notes, execution remarks"
          value={form.notes}
          onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
        />
        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          {livePrice ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setForm((current) => ({
                  ...current,
                  entryPrice: String(livePrice),
                }))
              }
            >
              Use live price
            </Button>
          ) : null}
          <Button type="submit" disabled={submitting}>
            {submitting ? "Sending..." : "Send Signal"}
          </Button>
          {message ? <span className="text-sm text-slate-300">{message}</span> : null}
        </div>
      </form>
    </Card>
  );
}

