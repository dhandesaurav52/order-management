import type {
  EconomicNewsItem,
  JournalEntry,
  LeaderboardEntry,
  MarketTick,
  TradingSignal,
} from "@signalx-pro/shared";

export const demoMarket: MarketTick[] = [
  {
    pair: "XAUUSD",
    price: 2348.52,
    change24h: 1.21,
    sparkline: [2339, 2341, 2343, 2344, 2346, 2348],
    updatedAt: new Date().toISOString(),
  },
  {
    pair: "EURUSD",
    price: 1.0842,
    change24h: -0.18,
    sparkline: [1.086, 1.0856, 1.0852, 1.0847, 1.0844, 1.0842],
    updatedAt: new Date().toISOString(),
  },
  {
    pair: "BTCUSD",
    price: 68342.6,
    change24h: 2.44,
    sparkline: [67110, 67480, 67740, 68010, 68220, 68342],
    updatedAt: new Date().toISOString(),
  },
];

export const demoSignals: TradingSignal[] = [
  {
    id: "demo-1",
    pair: "XAUUSD",
    type: "BUY",
    entryPrice: 2342.5,
    currentPrice: 2348.52,
    stopLoss: 2335,
    takeProfit1: 2352,
    takeProfit2: 2358.4,
    takeProfit3: 2365,
    confidence: 87,
    riskLevel: "MEDIUM",
    premiumOnly: true,
    status: "RUNNING",
    notes: "Breakout continuation after London range reclaim.",
    publishedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    winRatio: 72,
  },
  {
    id: "demo-2",
    pair: "EURUSD",
    type: "SELL",
    entryPrice: 1.0842,
    currentPrice: 1.0838,
    stopLoss: 1.0872,
    takeProfit1: 1.0815,
    takeProfit2: 1.0798,
    takeProfit3: 1.078,
    confidence: 78,
    riskLevel: "LOW",
    premiumOnly: false,
    status: "HIT_TP",
    notes: "Weak momentum after eurozone data miss.",
    publishedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    winRatio: 69,
  },
];

export const demoNews: EconomicNewsItem[] = [
  {
    id: "news-1",
    title: "US inflation outlook keeps gold volatility elevated",
    impact: "HIGH",
    currency: "USD",
    publishedAt: new Date().toISOString(),
    summary: "Gold traders are watching risk sentiment and bond yields for confirmation.",
  },
];

export const demoCalendar: { id: string; title: string; pair: string; eventAt: string; impact: "LOW" | "MEDIUM" | "HIGH" }[] = [
  {
    id: "cal-1",
    title: "Fed member speech",
    pair: "XAUUSD",
    eventAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    impact: "MEDIUM",
  },
];

export const demoJournal: JournalEntry[] = [
  {
    id: "journal-1",
    pair: "GBPUSD",
    direction: "BUY",
    entryPrice: 1.269,
    exitPrice: 1.2744,
    pnl: 54,
    notes: "Waited for retest before scaling in.",
    createdAt: new Date().toISOString(),
  },
];

export const demoLeaderboard: LeaderboardEntry[] = [
  { id: "lb-1", rank: 1, username: "Demo Trader", score: 2840, streak: 9 },
  { id: "lb-2", rank: 2, username: "Gold Hawk", score: 2710, streak: 7 },
];

