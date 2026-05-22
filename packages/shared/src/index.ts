export const forexPairs = [
  "XAUUSD",
  "EURUSD",
  "GBPUSD",
  "BTCUSD",
  "USDJPY",
  "US30",
] as const;

export const supportedLocales = ["en", "hi", "ar"] as const;
export const signalTypes = ["BUY", "SELL"] as const;
export const signalStatuses = [
  "SCHEDULED",
  "RUNNING",
  "HIT_TP",
  "HIT_SL",
  "CLOSED",
  "CANCELLED",
] as const;
export const riskLevels = ["LOW", "MEDIUM", "HIGH"] as const;
export const subscriptionPlans = ["FREE", "PREMIUM", "VIP"] as const;
export const notificationTypes = [
  "SIGNAL",
  "BROADCAST",
  "SYSTEM",
  "PAYMENT",
  "SUPPORT",
] as const;

export type SupportedLocale = (typeof supportedLocales)[number];
export type SignalType = (typeof signalTypes)[number];
export type SignalStatus = (typeof signalStatuses)[number];
export type RiskLevel = (typeof riskLevels)[number];
export type SubscriptionPlan = (typeof subscriptionPlans)[number];
export type NotificationType = (typeof notificationTypes)[number];
export type Role = "USER" | "ADMIN";

export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  role: Role;
  emailVerified: boolean;
  locale: SupportedLocale;
  timezone: string;
  referralCode: string;
  subscriptionPlan: SubscriptionPlan;
  subscriptionStatus?: string;
  isPremium: boolean;
  createdAt: string;
  lastSeenAt?: string | null;
}

export interface TradingSignal {
  id: string;
  pair: string;
  type: SignalType;
  entryPrice: number;
  currentPrice?: number | null;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2?: number | null;
  takeProfit3?: number | null;
  confidence: number;
  riskLevel: RiskLevel;
  chartImageUrl?: string | null;
  voiceNoteUrl?: string | null;
  premiumOnly: boolean;
  status: SignalStatus;
  notes?: string | null;
  scheduledFor?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy?: Pick<AppUser, "id" | "fullName">;
  bookmarkCount?: number;
  likeCount?: number;
  isBookmarked?: boolean;
  isLiked?: boolean;
  winRatio?: number;
}

export interface ChatThreadSummary {
  id: string;
  subject: string;
  status: "OPEN" | "PENDING" | "CLOSED";
  updatedAt: string;
  unreadCount: number;
  user?: Pick<AppUser, "id" | "fullName" | "email">;
}

export interface MarketTick {
  pair: string;
  price: number;
  change24h: number;
  sparkline: number[];
  updatedAt: string;
}

export interface DashboardMetrics {
  userCount: number;
  activeUsers: number;
  premiumUsers: number;
  signalsSent: number;
  hitRate: number;
  revenue: number;
}

export interface SubscriptionPlanCard {
  id: SubscriptionPlan;
  name: string;
  priceUsd: number;
  priceInr: number;
  description: string;
  features: string[];
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  username: string;
  score: number;
  streak: number;
}

export interface EconomicNewsItem {
  id: string;
  title: string;
  impact: "LOW" | "MEDIUM" | "HIGH";
  currency: string;
  publishedAt: string;
  summary: string;
}

export interface TradingCalendarEvent {
  id: string;
  title: string;
  pair: string;
  eventAt: string;
  impact: "LOW" | "MEDIUM" | "HIGH";
}

export interface JournalEntry {
  id: string;
  pair: string;
  direction: SignalType;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  notes: string;
  createdAt: string;
}

export interface ApiEnvelope<T> {
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
}

export const defaultPlans: SubscriptionPlanCard[] = [
  {
    id: "FREE",
    name: "Free",
    priceUsd: 0,
    priceInr: 0,
    description: "Starter access with delayed and limited signals.",
    features: ["3 daily signals", "Signal history", "Trading journal"],
  },
  {
    id: "PREMIUM",
    name: "Premium",
    priceUsd: 29,
    priceInr: 2499,
    description: "Realtime access with instant push and analytics.",
    features: ["Unlimited signals", "Realtime push alerts", "Premium-only broadcasts"],
  },
  {
    id: "VIP",
    name: "VIP",
    priceUsd: 79,
    priceInr: 6499,
    description: "High-touch support with AI insights and leaderboard perks.",
    features: ["All Premium benefits", "Priority support", "AI trade analysis"],
  },
];
