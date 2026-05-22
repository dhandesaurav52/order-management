import { Router } from "express";
import { z } from "zod";
import { asyncHandler, firstParam, HttpError } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { serializeSignal } from "../../lib/serializers";
import { AuthenticatedRequest, optionalAuth, requireAuth } from "../../middleware/auth";
import { getMarketTicks } from "../../services/market.service";

export const signalRoutes = Router();

signalRoutes.get(
  "/market",
  asyncHandler(async (_req, res) => {
    res.json({
      data: getMarketTicks(),
    });
  }),
);

signalRoutes.get(
  "/",
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const query = z
      .object({
        pair: z.string().optional(),
        status: z.string().optional(),
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(50).default(12),
      })
      .parse(req.query);

    const viewer = req.user
      ? await prisma.user.findUnique({
          where: { id: req.user.id },
          include: { subscription: true },
        })
      : null;

    const isPremiumViewer = Boolean(
      viewer?.subscription &&
        ["PREMIUM", "VIP"].includes(viewer.subscription.plan) &&
        ["ACTIVE", "TRIAL"].includes(viewer.subscription.status),
    );

    const signals = await prisma.signal.findMany({
      where: {
        pair: query.pair,
        status: query.status as
          | "SCHEDULED"
          | "RUNNING"
          | "HIT_TP"
          | "HIT_SL"
          | "CLOSED"
          | "CANCELLED"
          | undefined,
        publishedAt: { not: null },
        ...(isPremiumViewer ? {} : { premiumOnly: false }),
      },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
        bookmarks: { select: { userId: true } },
        likes: { select: { userId: true } },
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: query.limit,
      skip: (query.page - 1) * query.limit,
    });

    res.json({
      data: signals.map((signal) => serializeSignal(signal, req.user?.id)),
      meta: {
        page: query.page,
        limit: query.limit,
      },
    });
  }),
);

signalRoutes.get(
  "/:id",
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const signalId = firstParam(req.params.id, "signal id");
    const signal = await prisma.signal.findUnique({
      where: { id: signalId },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
        bookmarks: { select: { userId: true } },
        likes: { select: { userId: true } },
      },
    });

    if (!signal || !signal.publishedAt) {
      throw new HttpError(404, "Signal not found.");
    }

    if (signal.premiumOnly && req.user?.role !== "ADMIN") {
      const viewer = req.user
        ? await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { subscription: true },
          })
        : null;

      const isPremiumViewer = Boolean(
        viewer?.subscription &&
          ["PREMIUM", "VIP"].includes(viewer.subscription.plan) &&
          ["ACTIVE", "TRIAL"].includes(viewer.subscription.status),
      );

      if (!isPremiumViewer) {
        throw new HttpError(403, "Upgrade to Premium to access this signal.");
      }
    }

    await prisma.signal.update({
      where: { id: signal.id },
      data: {
        viewCount: {
          increment: 1,
        },
      },
    });

    res.json({
      data: serializeSignal(signal, req.user?.id),
    });
  }),
);

signalRoutes.post(
  "/:id/like",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const signalId = firstParam(req.params.id, "signal id");
    const signal = await prisma.signal.findUnique({ where: { id: signalId } });
    if (!signal || !signal.publishedAt) {
      throw new HttpError(404, "Signal not found.");
    }

    const existing = await prisma.signalLike.findFirst({
      where: {
        signalId,
        userId: req.user!.id,
      },
    });

    if (existing) {
      await prisma.signalLike.delete({ where: { id: existing.id } });
      return res.json({ message: "Signal unliked." });
    }

    await prisma.signalLike.create({
      data: {
        signalId,
        userId: req.user!.id,
      },
    });

    return res.json({ message: "Signal liked." });
  }),
);

signalRoutes.post(
  "/:id/bookmark",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const signalId = firstParam(req.params.id, "signal id");
    const signal = await prisma.signal.findUnique({ where: { id: signalId } });
    if (!signal || !signal.publishedAt) {
      throw new HttpError(404, "Signal not found.");
    }

    const existing = await prisma.signalBookmark.findFirst({
      where: {
        signalId,
        userId: req.user!.id,
      },
    });

    if (existing) {
      await prisma.signalBookmark.delete({ where: { id: existing.id } });
      return res.json({ message: "Bookmark removed." });
    }

    await prisma.signalBookmark.create({
      data: {
        signalId,
        userId: req.user!.id,
      },
    });

    return res.json({ message: "Signal bookmarked." });
  }),
);
