"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  EconomicNewsItem,
  MarketTick,
  TradingCalendarEvent,
  TradingSignal,
} from "@signalx-pro/shared";
import { ArrowUpRight, Bot, CalendarClock, Newspaper } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { LiveTicker } from "@/components/signal/live-ticker";
import { SignalCard } from "@/components/signal/signal-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { demoCalendar, demoNews, demoSignals } from "@/lib/demo-data";
import { formatRelative } from "@/lib/utils";

type DashboardData = {
  user: unknown;
  stats: {
    journalCount: number;
    bookmarkCount: number;
    unreadNotifications: number;
    openSupportThreads: number;
  };
  bookmarkedSignals: TradingSignal[];
  notifications: { id?: string; title: string; message: string; createdAt?: string }[];
  latestSignals: TradingSignal[];
};

export default function DashboardPage() {
  const { token, user, loadingAuth, liveSignals, market } = useApp();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [news, setNews] = useState<EconomicNewsItem[]>(demoNews);
  const [calendar, setCalendar] = useState<TradingCalendarEvent[]>(demoCalendar);
  const [analysisInput, setAnalysisInput] = useState({
    pair: "XAUUSD",
    direction: "BUY",
    entryPrice: "2342.5",
    stopLoss: "2335",
    takeProfit1: "2352",
    confidence: "82",
  });
  const [analysis, setAnalysis] = useState<null | {
    verdict: string;
    riskReward: number;
    confidenceBand: string;
    narrative: string;
    checklist: string[];
    caution: string;
  }>(null);

  useEffect(() => {
    if (!token) return;

    Promise.all([
      apiFetch<DashboardData>("/users/dashboard", { token }),
      apiFetch<EconomicNewsItem[]>("/content/news"),
      apiFetch<TradingCalendarEvent[]>("/content/calendar"),
    ])
      .then(([dashboardData, newsData, calendarData]) => {
        setDashboard(dashboardData);
        setNews(newsData);
        setCalendar(calendarData);
      })
      .catch(() => {
        setDashboard({
          user: null,
          stats: {
            journalCount: 4,
            bookmarkCount: 2,
            unreadNotifications: 1,
            openSupportThreads: 1,
          },
          bookmarkedSignals: demoSignals,
          notifications: [],
          latestSignals: demoSignals,
        });
      });
  }, [token]);

  const mergedSignals = useMemo(() => {
    const fromApi = dashboard?.latestSignals ?? demoSignals;
    const seen = new Set<string>();

    return [...liveSignals, ...fromApi].filter((signal) => {
      if (seen.has(signal.id)) return false;
      seen.add(signal.id);
      return true;
    });
  }, [dashboard?.latestSignals, liveSignals]);

  async function handleAnalyze() {
    try {
      const result = await apiFetch<{
        verdict: string;
        riskReward: number;
        confidenceBand: string;
        narrative: string;
        checklist: string[];
        caution: string;
      }>("/ai/analyze", {
        method: "POST",
        body: JSON.stringify({
          ...analysisInput,
          entryPrice: Number(analysisInput.entryPrice),
          stopLoss: Number(analysisInput.stopLoss),
          takeProfit1: Number(analysisInput.takeProfit1),
          confidence: Number(analysisInput.confidence),
          currentPrice: (market.find((tick) => tick.pair === analysisInput.pair) as MarketTick | undefined)?.price,
        }),
      });
      setAnalysis(result);
    } catch {
      setAnalysis(null);
    }
  }

  if (!token && !loadingAuth) {
    return (
      <Card>
        <div className="text-2xl font-semibold text-white">Log in to open your trading dashboard.</div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <LiveTicker />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Journal Entries", value: dashboard?.stats.journalCount ?? 0 },
          { label: "Bookmarks", value: dashboard?.stats.bookmarkCount ?? 0 },
          { label: "Unread Alerts", value: dashboard?.stats.unreadNotifications ?? 0 },
          { label: "Open Support", value: dashboard?.stats.openSupportThreads ?? 0 },
        ].map((item) => (
          <Card key={item.label}>
            <div className="text-xs uppercase tracking-[0.28em] text-slate-500">{item.label}</div>
            <div className="mt-2 text-3xl font-semibold text-white">{item.value}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Signal Feed</div>
              <div className="mt-1 text-2xl font-semibold text-white">Latest trade ideas</div>
            </div>
            <Badge className="border-cyan-400/20 bg-cyan-400/10 text-cyan-100">
              {user?.subscriptionPlan ?? "FREE"}
            </Badge>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {mergedSignals.slice(0, 4).map((signal) => (
              <SignalCard key={signal.id} signal={signal} />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
              <Newspaper size={14} />
              Economic News
            </div>
            <div className="mt-4 space-y-3">
              {news.slice(0, 3).map((item) => (
                <div key={item.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium text-white">{item.title}</div>
                    <Badge className="border-white/10 bg-white/5 text-slate-300">{item.impact}</Badge>
                  </div>
                  <div className="mt-2 text-sm text-slate-400">{item.summary}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
              <CalendarClock size={14} />
              Trading Calendar
            </div>
            <div className="mt-4 space-y-3">
              {calendar.slice(0, 3).map((event) => (
                <div key={event.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-medium text-white">{event.title}</div>
                    <Badge className="border-white/10 bg-white/5 text-slate-300">{event.impact}</Badge>
                  </div>
                  <div className="mt-2 text-sm text-slate-400">
                    {event.pair} • {formatRelative(event.eventAt)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-slate-500">
              <Bot size={14} />
              AI Trade Analysis
            </div>
            <div className="mt-2 text-2xl font-semibold text-white">Quick risk/reward coach</div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <select
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
                value={analysisInput.pair}
                onChange={(event) => setAnalysisInput((current) => ({ ...current, pair: event.target.value }))}
              >
                <option value="XAUUSD">XAUUSD</option>
                <option value="EURUSD">EURUSD</option>
                <option value="GBPUSD">GBPUSD</option>
                <option value="BTCUSD">BTCUSD</option>
              </select>
              <select
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100 outline-none"
                value={analysisInput.direction}
                onChange={(event) => setAnalysisInput((current) => ({ ...current, direction: event.target.value }))}
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
              <Input
                placeholder="Entry"
                value={analysisInput.entryPrice}
                onChange={(event) => setAnalysisInput((current) => ({ ...current, entryPrice: event.target.value }))}
              />
              <Input
                placeholder="Stop loss"
                value={analysisInput.stopLoss}
                onChange={(event) => setAnalysisInput((current) => ({ ...current, stopLoss: event.target.value }))}
              />
              <Input
                placeholder="TP1"
                value={analysisInput.takeProfit1}
                onChange={(event) => setAnalysisInput((current) => ({ ...current, takeProfit1: event.target.value }))}
              />
              <Input
                placeholder="Confidence"
                value={analysisInput.confidence}
                onChange={(event) => setAnalysisInput((current) => ({ ...current, confidence: event.target.value }))}
              />
            </div>
            <Button className="mt-4" onClick={handleAnalyze}>
              Analyze Setup
            </Button>
          </div>
          <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
            {analysis ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-[0.28em] text-slate-500">AI Verdict</div>
                    <div className="mt-1 text-2xl font-semibold text-white">{analysis.verdict}</div>
                  </div>
                  <Badge className="border-cyan-400/20 bg-cyan-400/10 text-cyan-100">
                    Band {analysis.confidenceBand}
                  </Badge>
                </div>
                <div className="mt-4 text-sm leading-6 text-slate-300">{analysis.narrative}</div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
                    <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Risk/Reward</div>
                    <div className="mt-1 text-xl font-semibold text-white">{analysis.riskReward}:1</div>
                  </div>
                  {analysis.checklist.slice(0, 2).map((item) => (
                    <div key={item} className="rounded-2xl border border-white/10 bg-black/15 p-3 text-sm text-slate-300">
                      {item}
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl border border-amber-400/15 bg-amber-400/8 p-3 text-sm text-amber-100">
                  {analysis.caution}
                </div>
              </>
            ) : (
              <div className="flex h-full min-h-[220px] items-center justify-center text-center text-sm leading-6 text-slate-400">
                Submit a setup to generate execution guidance, confidence framing, and risk/reward commentary.
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.28em] text-slate-500">Support & Alerts</div>
            <div className="mt-1 text-xl font-semibold text-white">Quick actions for your trading desk</div>
          </div>
          <a className="flex items-center gap-1 text-sm text-cyan-200 hover:text-cyan-100" href="/support">
            Open support
            <ArrowUpRight size={14} />
          </a>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(dashboard?.notifications ?? []).slice(0, 4).map((item, index) => (
            <div key={`${item.title}-${index}`} className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <div className="font-medium text-white">{item.title}</div>
              <div className="mt-1 text-sm text-slate-400">{item.message}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

