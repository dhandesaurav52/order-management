import { Prisma, type NotificationType, type Signal } from "@prisma/client";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { getIO } from "../lib/socket";
import { serializeSignal } from "../lib/serializers";

function getMessagingClient() {
  if (!env.FCM_PROJECT_ID || !env.FCM_CLIENT_EMAIL || !env.FCM_PRIVATE_KEY) {
    return null;
  }

  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: env.FCM_PROJECT_ID,
        clientEmail: env.FCM_CLIENT_EMAIL,
        privateKey: env.FCM_PRIVATE_KEY,
      }),
    });
  }

  return getMessaging();
}

async function pushToDevices(tokens: string[], title: string, body: string, data: Record<string, string>) {
  const client = getMessagingClient();
  if (!client || !tokens.length) {
    return;
  }

  await client.sendEachForMulticast({
    tokens,
    notification: { title, body },
    data,
  });
}

export async function notifyUsers(options: {
  userIds: string[];
  type: NotificationType;
  title: string;
  message: string;
  payload?: Record<string, unknown>;
}) {
  if (!options.userIds.length) {
    return;
  }

  const users = await prisma.user.findMany({
    where: { id: { in: options.userIds } },
    select: { id: true, pushToken: true },
  });

  await prisma.notification.createMany({
    data: users.map((user) => ({
      userId: user.id,
      type: options.type,
      title: options.title,
      message: options.message,
      payload: (options.payload ?? undefined) as Prisma.InputJsonValue | undefined,
    })),
  });

  const io = getIO();
  for (const user of users) {
    io.to(`user:${user.id}`).emit("notification:new", {
      title: options.title,
      message: options.message,
      type: options.type,
      payload: options.payload ?? null,
    });
  }

  await pushToDevices(
    users.map((user) => user.pushToken).filter((token): token is string => Boolean(token)),
    options.title,
    options.message,
    Object.fromEntries(
      Object.entries(options.payload ?? {}).map(([key, value]) => [key, String(value)]),
    ),
  );
}

export async function publishSignal(signal: Signal & { createdBy?: { id: string; fullName: string } }) {
  const eligibleUsers = await prisma.user.findMany({
    where: signal.premiumOnly
      ? {
          subscription: {
            is: {
              plan: { in: ["PREMIUM", "VIP"] },
              status: { in: ["ACTIVE", "TRIAL"] },
            },
          },
        }
      : undefined,
    select: { id: true },
  });

  const payload = {
    signalId: signal.id,
    pair: signal.pair,
    type: signal.type,
    premiumOnly: String(signal.premiumOnly),
  };

  await notifyUsers({
    userIds: eligibleUsers.map((user) => user.id),
    type: "SIGNAL",
    title: `${signal.pair} ${signal.type} signal`,
    message: `Entry ${signal.entryPrice} | SL ${signal.stopLoss} | TP1 ${signal.takeProfit1}`,
    payload,
  });

  const room = signal.premiumOnly ? "signals:premium" : "signals:all";
  getIO().to(room).emit("signal:new", serializeSignal(signal));
}

export async function broadcastMessage(options: {
  title: string;
  message: string;
  premiumOnly?: boolean;
}) {
  const recipients = await prisma.user.findMany({
    where: options.premiumOnly
      ? {
          subscription: {
            is: {
              plan: { in: ["PREMIUM", "VIP"] },
              status: { in: ["ACTIVE", "TRIAL"] },
            },
          },
        }
      : undefined,
    select: { id: true },
  });

  await notifyUsers({
    userIds: recipients.map((user) => user.id),
    type: "BROADCAST",
    title: options.title,
    message: options.message,
    payload: { premiumOnly: Boolean(options.premiumOnly) },
  });

  getIO().emit("broadcast:new", options);
}
