import { Prisma, PaymentProvider, PaymentStatus, SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import Razorpay from "razorpay";
import Stripe from "stripe";
import { prisma } from "../lib/prisma";
import { HttpError } from "../lib/http";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

export const planCatalog: Record<
  SubscriptionPlan,
  { name: string; priceUsd: number; priceInr: number; description: string; features: string[] }
> = {
  FREE: {
    name: "Free",
    priceUsd: 0,
    priceInr: 0,
    description: "Limited access for trial users.",
    features: ["3 daily signals", "Delayed access", "Journal"],
  },
  PREMIUM: {
    name: "Premium",
    priceUsd: 29,
    priceInr: 2499,
    description: "Unlimited realtime signals.",
    features: ["Unlimited signals", "Push notifications", "Priority broadcasts"],
  },
  VIP: {
    name: "VIP",
    priceUsd: 79,
    priceInr: 6499,
    description: "Priority support and AI insights.",
    features: ["Everything in Premium", "Priority support", "AI analysis"],
  },
};

export async function createCheckoutSession(options: {
  userId: string;
  email: string;
  plan: SubscriptionPlan;
  provider: PaymentProvider;
}) {
  const plan = planCatalog[options.plan];
  if (!plan) {
    throw new HttpError(400, "Unknown subscription plan.");
  }

  const payment = await prisma.payment.create({
    data: {
      userId: options.userId,
      plan: options.plan,
      provider: options.provider,
      status: PaymentStatus.PENDING,
      amount: options.provider === PaymentProvider.RAZORPAY ? plan.priceInr : plan.priceUsd,
      currency: options.provider === PaymentProvider.RAZORPAY ? "INR" : "USD",
    },
  });

  if (options.provider === PaymentProvider.STRIPE && stripe) {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: options.email,
      success_url: `${process.env.FRONTEND_URL ?? "http://localhost:3000"}/pricing?payment=success`,
      cancel_url: `${process.env.FRONTEND_URL ?? "http://localhost:3000"}/pricing?payment=cancelled`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(plan.priceUsd * 100),
            product_data: {
              name: `SignalX Pro ${plan.name}`,
              description: plan.description,
            },
          },
        },
      ],
      metadata: {
        paymentId: payment.id,
        userId: options.userId,
        plan: options.plan,
      },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        providerOrderId: session.id,
        checkoutUrl: session.url ?? undefined,
        metadata: { sessionId: session.id },
      },
    });

    return {
      paymentId: payment.id,
      checkoutUrl: session.url,
      providerOrderId: session.id,
    };
  }

  if (options.provider === PaymentProvider.RAZORPAY && razorpay) {
    const order = await razorpay.orders.create({
      amount: Math.round(plan.priceInr * 100),
      currency: "INR",
      receipt: payment.id,
      notes: {
        paymentId: payment.id,
        userId: options.userId,
        plan: options.plan,
      },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        providerOrderId: order.id,
        metadata: order as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      paymentId: payment.id,
      providerOrderId: order.id,
      amount: order.amount,
      currency: order.currency,
      razorpayKey: process.env.RAZORPAY_KEY_ID,
    };
  }

  const mockUrl = `${process.env.FRONTEND_URL ?? "http://localhost:3000"}/pricing?payment=mock&paymentId=${payment.id}`;
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId: `mock_${payment.id}`,
      checkoutUrl: mockUrl,
    },
  });

  return {
    paymentId: payment.id,
    checkoutUrl: mockUrl,
    providerOrderId: `mock_${payment.id}`,
    mocked: true,
  };
}

export async function confirmPayment(options: {
  paymentId: string;
  providerPaymentId?: string;
}) {
  const payment = await prisma.payment.findUnique({
    where: { id: options.paymentId },
    include: { user: true },
  });

  if (!payment) {
    throw new HttpError(404, "Payment record not found.");
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: PaymentStatus.SUCCEEDED,
      providerPaymentId: options.providerPaymentId,
    },
  });

  const renewsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.subscription.upsert({
    where: { userId: payment.userId },
    update: {
      plan: payment.plan,
      status: SubscriptionStatus.ACTIVE,
      renewsAt,
      canceledAt: null,
    },
    create: {
      userId: payment.userId,
      plan: payment.plan,
      status: SubscriptionStatus.ACTIVE,
      renewsAt,
    },
  });

  return payment;
}
