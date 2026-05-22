"use client";

import { ArrowDownRight, ArrowUpRight, Radio } from "lucide-react";
import type { MarketTick } from "@signalx-pro/shared";
import { useApp } from "@/components/providers/app-provider";
import { Card } from "@/components/ui/card";
import { cn, formatPrice } from "@/lib/utils";

function TickerItem({ tick }: { tick: MarketTick }) {
  const positive = tick.change24h >= 0;

  return (
    <div className="min-w-[148px] rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.24em] text-slate-400">
        <span>{tick.pair}</span>
        <span className={cn("flex items-center gap-1", positive ? "text-emerald-300" : "text-rose-300")}>
          {positive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {tick.change24h}%
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <div className="text-base font-semibold text-white">{formatPrice(tick.price)}</div>
        <div className="flex items-center gap-1 text-[11px] text-cyan-300">
          <Radio size={12} />
          Live
        </div>
      </div>
      <div className="mt-3 flex items-end gap-1">
        {tick.sparkline.slice(-12).map((value, index, array) => {
          const min = Math.min(...array);
          const max = Math.max(...array);
          const height = max === min ? 8 : ((value - min) / (max - min)) * 22 + 8;

          return (
            <span
              key={`${tick.pair}-${index}`}
              className={cn("w-1.5 rounded-full", positive ? "bg-emerald-300/90" : "bg-rose-300/90")}
              style={{ height }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function LiveTicker({ ticks }: { ticks?: MarketTick[] }) {
  const { market } = useApp();
  const data = ticks?.length ? ticks : market;

  return (
    <Card className="overflow-hidden p-3">
      <div className="flex items-center gap-2 px-2 pb-3 text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">
        <Radio size={14} className="text-cyan-300" />
        Live Market
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {data.map((tick) => (
          <TickerItem key={tick.pair} tick={tick} />
        ))}
      </div>
    </Card>
  );
}

