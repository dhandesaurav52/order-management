export const pairMeta: Record<
  string,
  { label: string; icon: string; accent: string; border: string; bg: string }
> = {
  XAUUSD: {
    label: "Gold",
    icon: "AU",
    accent: "text-amber-300",
    border: "border-amber-400/30",
    bg: "from-amber-500/25 via-amber-400/10 to-transparent",
  },
  EURUSD: {
    label: "Euro / Dollar",
    icon: "EU",
    accent: "text-cyan-300",
    border: "border-cyan-400/30",
    bg: "from-cyan-500/25 via-cyan-400/10 to-transparent",
  },
  GBPUSD: {
    label: "Pound / Dollar",
    icon: "GB",
    accent: "text-emerald-300",
    border: "border-emerald-400/30",
    bg: "from-emerald-500/25 via-emerald-400/10 to-transparent",
  },
  BTCUSD: {
    label: "Bitcoin",
    icon: "BTC",
    accent: "text-orange-300",
    border: "border-orange-400/30",
    bg: "from-orange-500/25 via-orange-400/10 to-transparent",
  },
};

export function getPairMeta(pair: string) {
  return (
    pairMeta[pair] ?? {
      label: pair,
      icon: pair.slice(0, 3).toUpperCase(),
      accent: "text-slate-100",
      border: "border-white/10",
      bg: "from-white/10 via-white/5 to-transparent",
    }
  );
}

