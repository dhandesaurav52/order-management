import path from "path";
import { Router } from "express";
import { z } from "zod";
import { asyncHandler, firstParam, HttpError } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { serializeSignal } from "../../lib/serializers";
import { upload } from "../../lib/upload";
import { AuthenticatedRequest, requireAdmin, requireAuth } from "../../middleware/auth";
import { getCurrentPrice } from "../../services/market.service";
import { broadcastMessage, publishSignal } from "../../services/notification.service";

export const adminRoutes = Router();

adminRoutes.use(requireAuth, requireAdmin);

const optionalNumberField = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
  z.number().optional(),
);

const optionalDateTimeField = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? undefined : value),
  z.string().datetime().optional(),
);

const signalSchema = z.object({
  pair: z.string().min(3).max(20),
  type: z.enum(["BUY", "SELL"]),
  entryPrice: z.coerce.number(),
  stopLoss: z.coerce.number(),
  takeProfit1: z.coerce.number(),
  takeProfit2: optionalNumberField,
  takeProfit3: optionalNumberField,
  confidence: z.coerce.number().min(1).max(100),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
  premiumOnly: z
    .union([z.boolean(), z.string()])
    .transform((value) => value === true || value === "true"),
  notes: z.string().max(500).optional(),
  scheduledFor: optionalDateTimeField,
});

function fileToUrl(file?: Express.Multer.File) {
  if (!file) {
    return undefined;
  }

  const category = file.mimetype.startsWith("image/") ? "images" : "audio";
  return `/uploads/${category}/${path.basename(file.path)}`;
}

adminRoutes.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const [userCount, premiumUsers, signalCount, successfulSignals, totalPayments, activeUsers] =
      await Promise.all([
        prisma.user.count(),
        prisma.subscription.count({
          where: { plan: { in: ["PREMIUM", "VIP"] }, status: { in: ["ACTIVE", "TRIAL"] } },
        }),
        prisma.signal.count({ where: { publishedAt: { not: null } } }),
        prisma.signal.count({ where: { status: "HIT_TP" } }),
        prisma.payment.aggregate({
          _sum: {
            amount: true,
          },
          where: { status: "SUCCEEDED" },
        }),
        prisma.user.count({
          where: {
            lastSeenAt: {
              gte: new Date(Date.now() - 15 * 60 * 1000),
            },
          },
        }),
      ]);

    res.json({
      data: {
        userCount,
        activeUsers,
        premiumUsers,
        signalsSent: signalCount,
        hitRate: signalCount ? Number(((successfulSignals / signalCount) * 100).toFixed(1)) : 0,
        revenue: totalPayments._sum.amount ?? 0,
      },
    });
  }),
);

adminRoutes.get(
  "/users",
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      include: { subscription: true },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    res.json({
      data: users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        plan: user.subscription?.plan ?? "FREE",
        status: user.subscription?.status ?? "INACTIVE",
        createdAt: user.createdAt,
        lastSeenAt: user.lastSeenAt,
      })),
    });
  }),
);

adminRoutes.get(
  "/signals",
  asyncHandler(async (_req, res) => {
    const signals = await prisma.signal.findMany({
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
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.json({
      data: signals.map((signal) => serializeSignal(signal)),
    });
  }),
);

adminRoutes.post(
  "/signals",
  upload.fields([
    { name: "chartImage", maxCount: 1 },
    { name: "voiceNote", maxCount: 1 },
  ]),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const input = signalSchema.parse(req.body);
    const files = req.files as Record<string, Express.Multer.File[] | undefined>;
    const scheduledFor = input.scheduledFor ? new Date(input.scheduledFor) : undefined;
    const isScheduled = Boolean(scheduledFor && scheduledFor > new Date());

    const signal = await prisma.signal.create({
      data: {
        pair: input.pair,
        type: input.type,
        entryPrice: input.entryPrice,
        currentPrice: getCurrentPrice(input.pair) ?? input.entryPrice,
        stopLoss: input.stopLoss,
        takeProfit1: input.takeProfit1,
        takeProfit2: input.takeProfit2,
        takeProfit3: input.takeProfit3,
        confidence: input.confidence,
        riskLevel: input.riskLevel,
        premiumOnly: input.premiumOnly,
        notes: input.notes,
        scheduledFor,
        status: isScheduled ? "SCHEDULED" : "RUNNING",
        publishedAt: isScheduled ? null : new Date(),
        chartImageUrl: fileToUrl(files.chartImage?.[0]),
        voiceNoteUrl: fileToUrl(files.voiceNote?.[0]),
        createdById: req.user!.id,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    if (!isScheduled) {
      await publishSignal(signal);
    }

    res.status(201).json({
      message: isScheduled ? "Signal scheduled." : "Signal published.",
      data: serializeSignal(signal),
    });
  }),
);

adminRoutes.put(
  "/signals/:id",
  upload.fields([
    { name: "chartImage", maxCount: 1 },
    { name: "voiceNote", maxCount: 1 },
  ]),
  asyncHandler(async (req, res) => {
    const signalId = firstParam(req.params.id, "signal id");
    const input = signalSchema.partial().parse(req.body);
    const existing = await prisma.signal.findUnique({ where: { id: signalId } });

    if (!existing) {
      throw new HttpError(404, "Signal not found.");
    }

    const files = req.files as Record<string, Express.Multer.File[] | undefined>;
    const scheduledFor = input.scheduledFor ? new Date(input.scheduledFor) : existing.scheduledFor;
    const isScheduled = Boolean(scheduledFor && scheduledFor > new Date());

    const signal = await prisma.signal.update({
      where: { id: signalId },
      data: {
        pair: input.pair ?? existing.pair,
        type: input.type ?? existing.type,
        entryPrice: input.entryPrice ?? existing.entryPrice,
        stopLoss: input.stopLoss ?? existing.stopLoss,
        takeProfit1: input.takeProfit1 ?? existing.takeProfit1,
        takeProfit2: input.takeProfit2 ?? existing.takeProfit2,
        takeProfit3: input.takeProfit3 ?? existing.takeProfit3,
        confidence: input.confidence ?? existing.confidence,
        riskLevel: input.riskLevel ?? existing.riskLevel,
        premiumOnly: input.premiumOnly ?? existing.premiumOnly,
        notes: input.notes ?? existing.notes,
        scheduledFor,
        status: isScheduled ? "SCHEDULED" : existing.status === "SCHEDULED" ? "RUNNING" : existing.status,
        publishedAt:
          existing.publishedAt ?? (!isScheduled ? new Date() : null),
        chartImageUrl: fileToUrl(files.chartImage?.[0]) ?? existing.chartImageUrl,
        voiceNoteUrl: fileToUrl(files.voiceNote?.[0]) ?? existing.voiceNoteUrl,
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
    });

    if (!isScheduled && existing.status === "SCHEDULED" && !existing.publishedAt) {
      await publishSignal(signal);
    }

    res.json({
      message: "Signal updated.",
      data: serializeSignal(signal),
    });
  }),
);

adminRoutes.patch(
  "/signals/:id/status",
  asyncHandler(async (req, res) => {
    const signalId = firstParam(req.params.id, "signal id");
    const input = z
      .object({
        status: z.enum(["RUNNING", "HIT_TP", "HIT_SL", "CLOSED", "CANCELLED"]),
        resultPips: z.coerce.number().optional(),
        winRatio: z.coerce.number().min(0).max(100).optional(),
      })
      .parse(req.body);

    const signal = await prisma.signal.update({
      where: { id: signalId },
      data: {
        status: input.status,
        resultPips: input.resultPips,
        winRatio: input.winRatio,
        closedAt: ["HIT_TP", "HIT_SL", "CLOSED", "CANCELLED"].includes(input.status)
          ? new Date()
          : null,
      },
    });

    res.json({
      message: "Signal status updated.",
      data: signal,
    });
  }),
);

adminRoutes.delete(
  "/signals/:id",
  asyncHandler(async (req, res) => {
    const signalId = firstParam(req.params.id, "signal id");
    await prisma.signal.delete({ where: { id: signalId } });
    res.json({
      message: "Signal deleted.",
    });
  }),
);

adminRoutes.post(
  "/broadcast",
  asyncHandler(async (req, res) => {
    const input = z
      .object({
        title: z.string().min(3).max(80),
        message: z.string().min(5).max(400),
        premiumOnly: z.boolean().optional(),
      })
      .parse(req.body);

    await broadcastMessage(input);

    res.json({
      message: "Broadcast sent.",
    });
  }),
);

adminRoutes.get(
  "/analytics",
  asyncHandler(async (_req, res) => {
    const signals = await prisma.signal.findMany({
      select: {
        pair: true,
        status: true,
        confidence: true,
        premiumOnly: true,
      },
    });

    const analytics = Object.values(
      signals.reduce<Record<string, { pair: string; total: number; wins: number; losses: number; premium: number }>>(
        (accumulator, signal) => {
          if (!accumulator[signal.pair]) {
            accumulator[signal.pair] = {
              pair: signal.pair,
              total: 0,
              wins: 0,
              losses: 0,
              premium: 0,
            };
          }

          accumulator[signal.pair].total += 1;
          if (signal.status === "HIT_TP") {
            accumulator[signal.pair].wins += 1;
          }
          if (signal.status === "HIT_SL") {
            accumulator[signal.pair].losses += 1;
          }
          if (signal.premiumOnly) {
            accumulator[signal.pair].premium += 1;
          }

          return accumulator;
        },
        {},
      ),
    ).map((entry) => ({
      ...entry,
      winRate: entry.total ? Number(((entry.wins / entry.total) * 100).toFixed(1)) : 0,
    }));

    res.json({
      data: analytics,
    });
  }),
);
