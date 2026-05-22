"use client";

import { Bookmark, Heart, ShieldCheck, Target, Timer } from "lucide-react";
import type { TradingSignal } from "@signalx-pro/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getPairMeta } from "@/lib/pairs";
import { cn, formatPrice, formatRelative } from "@/lib/utils";

type SignalCardProps = {
  signal: TradingSignal;
  onLike?: (signal: TradingSignal) => void;
  onBookmark?: (signal: TradingSignal) => void;
};

export function SignalCard({ signal, onLike, onBookmark }: SignalCardProps) {
  const meta = getPairMeta(signal.pair);
  const isBuy = signal.type === "BUY";

  return (
    <Card className="group relative overflow-hidden p-0">
      <div className={cn("absolute inset-0 bg-gradient-to-br opacity-80", meta.bg)} />
      <div className="relative space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-2xl border bg-black/20 text-sm font-bold tracking-[0.18em]",
                meta.border,
                meta.accent,
              )}
            >
              {meta.icon}
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.28em] text-slate-400">{meta.label}</div>
              <div className="mt-1 text-xl font-semibold text-white">{signal.pair}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              className={cn(
                isBuy
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                  : "border-rose-400/30 bg-rose-400/10 text-rose-200",
              )}
            >
              {signal.type}
            </Badge>
            {signal.premiumOnly ? (
              <Badge className="border-amber-400/30 bg-amber-400/10 text-amber-200">Premium</Badge>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
            <div className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Entry</div>
            <div className="mt-1 text-base font-semibold text-white">{formatPrice(signal.entryPrice)}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
            <div className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Stop</div>
            <div className="mt-1 text-base font-semibold text-rose-200">{formatPrice(signal.stopLoss)}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
            <div className="text-[11px] uppercase tracking-[0.28em] text-slate-500">TP1</div>
            <div className="mt-1 text-base font-semibold text-emerald-200">{formatPrice(signal.takeProfit1)}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/15 p-3">
            <div className="text-[11px] uppercase tracking-[0.28em] text-slate-500">Win Ratio</div>
            <div className="mt-1 text-base font-semibold text-white">{signal.winRatio ?? signal.confidence}%</div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.24em] text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck size={13} />
              Confidence
            </span>
            <span>{signal.confidence}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/6">
            <div
              className={cn(
                "h-2 rounded-full",
                isBuy ? "bg-gradient-to-r from-emerald-300 to-cyan-300" : "bg-gradient-to-r from-rose-300 to-orange-300",
              )}
              style={{ width: `${signal.confidence}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <Target size={13} />
            {signal.takeProfit2 ? `TP2 ${formatPrice(signal.takeProfit2)}` : "Single target"}
          </span>
          <span className="flex items-center gap-1">
            <Timer size={13} />
            {formatRelative(signal.publishedAt ?? signal.createdAt)}
          </span>
          <Badge className="border-white/10 bg-white/5 text-slate-300">{signal.status.replace("_", " ")}</Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => onLike?.(signal)}>
            <Heart size={14} className={cn(signal.isLiked && "text-rose-300")} />
            <span className="ml-2">Like</span>
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => onBookmark?.(signal)}>
            <Bookmark size={14} className={cn(signal.isBookmarked && "text-amber-200")} />
            <span className="ml-2">Save</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}

