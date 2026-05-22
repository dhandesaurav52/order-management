import { PaymentProvider, SubscriptionPlan } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { asyncHandler, HttpError } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { notifyUsers } from "../../services/notification.service";
import { confirmPayment, createCheckoutSession, planCatalog } from "../../services/payment.service";
import { AuthenticatedRequest, requireAuth } from "../../middleware/auth";

export const subscriptionRoutes = Router();

subscriptionRoutes.get("/plans", (_req, res) => {
  res.json({
    data: Object.entries(planCatalog).map(([id, plan]) => ({
      id,
      ...plan,
    })),
  });
});

subscriptionRoutes.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const subscription = await prisma.subscription.findUnique({
      where: { userId: req.user!.id },
    });

    res.json({
      data: subscription,
    });
  }),
);

subscriptionRoutes.post(
  "/checkout",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const input = z
      .object({
        plan: z.nativeEnum(SubscriptionPlan),
        provider: z.nativeEnum(PaymentProvider),
      })
      .parse(req.body);

    if (input.plan === SubscriptionPlan.FREE) {
      throw new HttpError(400, "Free plan does not require checkout.");
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    });

    if (!user) {
      throw new HttpError(404, "User not found.");
    }

    const session = await createCheckoutSession({
      userId: user.id,
      email: user.email,
      plan: input.plan,
      provider: input.provider,
    });

    res.status(201).json({
      message: "Checkout session created.",
      data: session,
    });
  }),
);

subscriptionRoutes.post(
  "/confirm",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const input = z
      .object({
        paymentId: z.string().min(10),
        providerPaymentId: z.string().optional(),
      })
      .parse(req.body);

    const paymentRecord = await prisma.payment.findUnique({
      where: { id: input.paymentId },
    });

    if (!paymentRecord) {
      throw new HttpError(404, "Payment not found.");
    }

    if (paymentRecord.userId !== req.user!.id && req.user!.role !== "ADMIN") {
      throw new HttpError(403, "You do not have access to this payment.");
    }

    const payment = await confirmPayment(input);

    await notifyUsers({
      userIds: [payment.userId],
      type: "PAYMENT",
      title: "Subscription activated",
      message: `Your ${payment.plan} plan is now active.`,
      payload: {
        paymentId: payment.id,
        plan: payment.plan,
      },
    });

    res.json({
      message: "Payment confirmed and subscription activated.",
      data: payment,
    });
  }),
);

subscriptionRoutes.get(
  "/payments",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const payments = await prisma.payment.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    res.json({
      data: payments,
    });
  }),
);
