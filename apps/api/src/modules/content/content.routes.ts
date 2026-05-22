import { Router } from "express";
import { asyncHandler } from "../../lib/http";
import { prisma } from "../../lib/prisma";

export const contentRoutes = Router();

contentRoutes.get(
  "/news",
  asyncHandler(async (_req, res) => {
    const news = await prisma.economicNewsItem.findMany({
      orderBy: { publishedAt: "desc" },
      take: 20,
    });

    res.json({
      data: news,
    });
  }),
);

contentRoutes.get(
  "/calendar",
  asyncHandler(async (_req, res) => {
    const events = await prisma.tradingCalendarEvent.findMany({
      orderBy: { eventAt: "asc" },
      take: 20,
    });

    res.json({
      data: events,
    });
  }),
);

contentRoutes.get(
  "/leaderboard",
  asyncHandler(async (_req, res) => {
    const leaderboard = await prisma.leaderboardEntry.findMany({
      include: {
        user: {
          select: {
            fullName: true,
          },
        },
      },
      orderBy: [{ rank: "asc" }, { score: "desc" }],
      take: 20,
    });

    res.json({
      data: leaderboard.map((entry, index) => ({
        id: entry.id,
        rank: entry.rank || index + 1,
        username: entry.user.fullName,
        score: entry.score,
        streak: entry.streak,
      })),
    });
  }),
);

