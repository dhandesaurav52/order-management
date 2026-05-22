import bcrypt from "bcryptjs";
import { PrismaClient, Role, SubscriptionPlan, SubscriptionStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("Admin@12345", 12);
  const userPassword = await bcrypt.hash("Trader@12345", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@signalxpro.com" },
    update: {},
    create: {
      email: "admin@signalxpro.com",
      fullName: "SignalX Admin",
      passwordHash: adminPassword,
      role: Role.ADMIN,
      emailVerified: true,
      locale: "en",
      timezone: "Asia/Kolkata",
      referralCode: "SIGNALXADMIN",
    },
  });

  const user = await prisma.user.upsert({
    where: { email: "trader@signalxpro.com" },
    update: {},
    create: {
      email: "trader@signalxpro.com",
      fullName: "Demo Trader",
      passwordHash: userPassword,
      role: Role.USER,
      emailVerified: true,
      locale: "en",
      timezone: "Asia/Kolkata",
      referralCode: "DEMOFX001",
    },
  });

  await prisma.subscription.upsert({
    where: { userId: admin.id },
    update: {
      plan: SubscriptionPlan.VIP,
      status: SubscriptionStatus.ACTIVE,
    },
    create: {
      userId: admin.id,
      plan: SubscriptionPlan.VIP,
      status: SubscriptionStatus.ACTIVE,
      renewsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: {
      plan: SubscriptionPlan.PREMIUM,
      status: SubscriptionStatus.ACTIVE,
    },
    create: {
      userId: user.id,
      plan: SubscriptionPlan.PREMIUM,
      status: SubscriptionStatus.ACTIVE,
      renewsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  const signalCount = await prisma.signal.count();
  if (signalCount === 0) {
    await prisma.signal.createMany({
      data: [
        {
          pair: "XAUUSD",
          type: "BUY",
          entryPrice: 2342.5,
          currentPrice: 2345.2,
          stopLoss: 2335.0,
          takeProfit1: 2352.0,
          takeProfit2: 2358.5,
          takeProfit3: 2365.0,
          confidence: 87,
          riskLevel: "MEDIUM",
          premiumOnly: true,
          status: "RUNNING",
          notes: "Gold breakout above London session resistance.",
          publishedAt: new Date(),
          createdById: admin.id,
          winRatio: 72,
        },
        {
          pair: "EURUSD",
          type: "SELL",
          entryPrice: 1.0842,
          currentPrice: 1.0836,
          stopLoss: 1.087,
          takeProfit1: 1.0815,
          takeProfit2: 1.0798,
          takeProfit3: 1.078,
          confidence: 79,
          riskLevel: "LOW",
          premiumOnly: false,
          status: "HIT_TP",
          notes: "Weak euro sentiment after soft PMI print.",
          publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
          createdById: admin.id,
          winRatio: 68,
        },
      ],
    });
  }

  if ((await prisma.economicNewsItem.count()) === 0) {
    await prisma.economicNewsItem.createMany({
      data: [
        {
          title: "US Core PCE outlook in focus",
          currency: "USD",
          impact: "HIGH",
          summary: "Markets are pricing elevated volatility around inflation guidance.",
          publishedAt: new Date(),
        },
        {
          title: "BoE commentary pressures GBP pairs",
          currency: "GBP",
          impact: "MEDIUM",
          summary: "Traders expect range-bound action until the next policy signal.",
          publishedAt: new Date(Date.now() - 60 * 60 * 1000),
        },
      ],
    });
  }

  if ((await prisma.tradingCalendarEvent.count()) === 0) {
    await prisma.tradingCalendarEvent.createMany({
      data: [
        {
          title: "US Non-Farm Payroll Preview",
          pair: "EURUSD",
          impact: "HIGH",
          eventAt: new Date(Date.now() + 6 * 60 * 60 * 1000),
        },
        {
          title: "Fed Member Speech",
          pair: "XAUUSD",
          impact: "MEDIUM",
          eventAt: new Date(Date.now() + 10 * 60 * 60 * 1000),
        },
      ],
    });
  }

  await prisma.leaderboardEntry.upsert({
    where: { userId: user.id },
    update: { score: 2840, rank: 1, streak: 9 },
    create: { userId: user.id, score: 2840, rank: 1, streak: 9 },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

