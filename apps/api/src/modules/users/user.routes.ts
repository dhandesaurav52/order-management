import { Router } from "express";
import { z } from "zod";
import { asyncHandler, firstParam, HttpError } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { serializeNotification, serializeSignal, serializeUser } from "../../lib/serializers";
import { AuthenticatedRequest, requireAuth } from "../../middleware/auth";

export const userRoutes = Router();

userRoutes.use(requireAuth);

userRoutes.get(
  "/profile",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { subscription: true },
    });

    if (!user) {
      throw new HttpError(404, "User not found.");
    }

    res.json({
      data: serializeUser(user),
    });
  }),
);

userRoutes.patch(
  "/profile",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const input = z
      .object({
        fullName: z.string().min(2).max(80).optional(),
        avatarUrl: z.string().url().optional(),
        phone: z.string().max(20).optional(),
        locale: z.string().max(10).optional(),
        timezone: z.string().max(80).optional(),
      })
      .parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: input,
      include: { subscription: true },
    });

    res.json({
      message: "Profile updated.",
      data: serializeUser(user),
    });
  }),
);

userRoutes.get(
  "/dashboard",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const [user, journalCount, bookmarkCount, bookmarks, notifications, supportThreads] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user!.id },
        include: { subscription: true },
      }),
      prisma.tradeJournalEntry.count({ where: { userId: req.user!.id } }),
      prisma.signalBookmark.count({ where: { userId: req.user!.id } }),
      prisma.signalBookmark.findMany({
        where: { userId: req.user!.id },
        include: {
          signal: {
            include: {
              createdBy: {
                select: { id: true, fullName: true },
              },
              bookmarks: { select: { userId: true } },
              likes: { select: { userId: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      prisma.notification.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.chatThread.count({
        where: { userId: req.user!.id, status: { in: ["OPEN", "PENDING"] } },
      }),
    ]);

    if (!user) {
      throw new HttpError(404, "User not found.");
    }

    const accessibleSignals = await prisma.signal.findMany({
      where: {
        publishedAt: { not: null },
        ...(user.subscription && ["PREMIUM", "VIP"].includes(user.subscription.plan)
          ? {}
          : { premiumOnly: false }),
      },
      include: {
        createdBy: {
          select: { id: true, fullName: true },
        },
        bookmarks: { select: { userId: true } },
        likes: { select: { userId: true } },
      },
      orderBy: { publishedAt: "desc" },
      take: 6,
    });

    res.json({
      data: {
        user: serializeUser(user),
        stats: {
          journalCount,
          bookmarkCount,
          unreadNotifications: notifications.filter((notification) => !notification.readAt).length,
          openSupportThreads: supportThreads,
        },
        bookmarkedSignals: bookmarks.map((bookmark) => serializeSignal(bookmark.signal, req.user!.id)),
        notifications: notifications.map(serializeNotification),
        latestSignals: accessibleSignals.map((signal) => serializeSignal(signal, req.user!.id)),
      },
    });
  }),
);

userRoutes.get(
  "/bookmarks",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const bookmarks = await prisma.signalBookmark.findMany({
      where: { userId: req.user!.id },
      include: {
        signal: {
          include: {
            createdBy: { select: { id: true, fullName: true } },
            bookmarks: { select: { userId: true } },
            likes: { select: { userId: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({
      data: bookmarks.map((bookmark) => serializeSignal(bookmark.signal, req.user!.id)),
    });
  }),
);

userRoutes.get(
  "/journal",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const entries = await prisma.tradeJournalEntry.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
    });

    res.json({
      data: entries,
    });
  }),
);

userRoutes.post(
  "/journal",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const input = z
      .object({
        pair: z.string().min(3).max(20),
        direction: z.enum(["BUY", "SELL"]),
        entryPrice: z.coerce.number(),
        exitPrice: z.coerce.number(),
        pnl: z.coerce.number(),
        notes: z.string().min(3).max(500),
      })
      .parse(req.body);

    const entry = await prisma.tradeJournalEntry.create({
      data: {
        userId: req.user!.id,
        ...input,
      },
    });

    res.status(201).json({
      message: "Journal entry saved.",
      data: entry,
    });
  }),
);

userRoutes.get(
  "/notifications",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.json({
      data: notifications.map(serializeNotification),
    });
  }),
);

userRoutes.post(
  "/notifications/:id/read",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const notificationId = firstParam(req.params.id, "notification id");
    const updated = await prisma.notification.updateMany({
      where: { id: notificationId, userId: req.user!.id },
      data: { readAt: new Date() },
    });

    if (!updated.count) {
      throw new HttpError(404, "Notification not found.");
    }

    res.json({
      message: "Notification marked as read.",
    });
  }),
);

userRoutes.post(
  "/notifications/read-all",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, readAt: null },
      data: { readAt: new Date() },
    });

    res.json({
      message: "All notifications marked as read.",
    });
  }),
);

userRoutes.get(
  "/referrals",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        referrals: {
          select: {
            id: true,
            fullName: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!user) {
      throw new HttpError(404, "User not found.");
    }

    res.json({
      data: {
        referralCode: user.referralCode,
        referrals: user.referrals,
        totalReferrals: user.referrals.length,
      },
    });
  }),
);
