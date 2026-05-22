import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../lib/http";

export const aiRoutes = Router();

aiRoutes.post(
  "/analyze",
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        pair: z.string().min(3).max(20),
        direction: z.enum(["BUY", "SELL"]),
        entryPrice: z.coerce.number(),
        stopLoss: z.coerce.number(),
        takeProfit1: z.coerce.number(),
        confidence: z.coerce.number().min(1).max(100),
        currentPrice: z.coerce.number().optional(),
      })
      .parse(req.body);

    const risk = Math.abs(input.entryPrice - input.stopLoss);
    const reward = Math.abs(input.takeProfit1 - input.entryPrice);
    const riskReward = reward && risk ? Number((reward / risk).toFixed(2)) : 0;
    const marketDistance = input.currentPrice
      ? Number(Math.abs(input.currentPrice - input.entryPrice).toFixed(4))
      : 0;

    const verdict =
      riskReward >= 2 && input.confidence >= 75
        ? "High-quality setup"
        : riskReward >= 1.3
          ? "Tradable with disciplined execution"
          : "Below preferred risk/reward threshold";

    const checklist = [
      `${input.direction} bias on ${input.pair} is supported by a ${input.confidence}% confidence score.`,
      `Estimated risk/reward is ${riskReward}:1 using TP1 and stop loss.`,
      marketDistance
        ? `Current market is ${marketDistance} away from planned entry, so slippage control matters.`
        : "Entry is being evaluated without a live market price reference.",
    ];

    res.json({
      data: {
        verdict,
        riskReward,
        confidenceBand: input.confidence >= 80 ? "A" : input.confidence >= 65 ? "B" : "C",
        narrative: `This ${input.direction.toLowerCase()} setup on ${input.pair} favors ${
          riskReward >= 2 ? "aggressive continuation" : "measured execution"
        } with risk capped at ${risk.toFixed(4)} and reward potential of ${reward.toFixed(4)}.`,
        checklist,
        caution:
          input.confidence < 70
            ? "Confidence is moderate. Wait for confirmation before full-size entries."
            : "Confidence is strong, but macro event timing should still be checked.",
      },
    });
  }),
);
