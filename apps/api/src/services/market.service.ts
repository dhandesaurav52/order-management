import { env } from "../config/env";
import { getIO } from "../lib/socket";

type TickState = {
  pair: string;
  price: number;
  change24h: number;
  sparkline: number[];
  updatedAt: string;
};

const basePrices: Record<string, number> = {
  XAUUSD: 2348.5,
  EURUSD: 1.0842,
  GBPUSD: 1.2731,
  BTCUSD: 68342.6,
  USDJPY: 155.82,
  US30: 39210.4,
};

const marketState = new Map<string, TickState>(
  Object.entries(basePrices).map(([pair, price]) => [
    pair,
    {
      pair,
      price,
      change24h: 0,
      sparkline: Array.from({ length: 18 }, (_, index) => price + index * 0.01),
      updatedAt: new Date().toISOString(),
    },
  ]),
);

function randomize(pair: string, price: number) {
  const scale = pair === "BTCUSD" ? 85 : pair === "XAUUSD" ? 0.85 : 0.0025;
  return price + (Math.random() - 0.5) * scale;
}

function tickMarket() {
  for (const [pair, current] of marketState.entries()) {
    const nextPrice = Number(randomize(pair, current.price).toFixed(pair.includes("USD") && pair !== "BTCUSD" && pair !== "XAUUSD" ? 4 : 2));
    const sparkline = [...current.sparkline.slice(-17), nextPrice];

    marketState.set(pair, {
      pair,
      price: nextPrice,
      change24h: Number((((nextPrice - basePrices[pair]) / basePrices[pair]) * 100).toFixed(2)),
      sparkline,
      updatedAt: new Date().toISOString(),
    });
  }

  try {
    getIO().emit("market:ticks", getMarketTicks());
  } catch {
    return;
  }
}

export function getMarketTicks() {
  return [...marketState.values()];
}

export function getCurrentPrice(pair: string) {
  return marketState.get(pair)?.price ?? null;
}

export function startMarketStream() {
  if (env.MARKET_MODE === "api" && env.MARKET_API_URL) {
    console.info("External market API mode selected. Falling back to simulated stream until provider adapter is added.");
  }

  setInterval(tickMarket, 1000);
}

