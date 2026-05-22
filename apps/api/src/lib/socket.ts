import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { prisma } from "./prisma";
import { verifyAccessToken } from "./jwt";
import { env } from "../config/env";

export interface SocketUser {
  id: string;
  role: "USER" | "ADMIN";
  subscriptionPlan?: string;
}

let io: Server | null = null;

export function initSocket(server: HttpServer) {
  io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const bearer =
        (socket.handshake.auth.token as string | undefined) ??
        socket.handshake.headers.authorization?.replace("Bearer ", "");

      if (!bearer) {
        return next();
      }

      const decoded = verifyAccessToken(bearer);
      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        include: { subscription: true },
      });

      if (!user) {
        return next();
      }

      socket.data.user = {
        id: user.id,
        role: user.role,
        subscriptionPlan: user.subscription?.plan ?? "FREE",
      } satisfies SocketUser;

      return next();
    } catch {
      return next();
    }
  });

  io.on("connection", async (socket) => {
    const user = socket.data.user as SocketUser | undefined;

    socket.join("signals:all");

    if (user) {
      socket.join(`user:${user.id}`);
      socket.join(`role:${user.role}`);

      if (user.subscriptionPlan && user.subscriptionPlan !== "FREE") {
        socket.join("signals:premium");
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { lastSeenAt: new Date() },
      });
    }

    socket.on("support:join", (threadId: string) => {
      if (threadId) {
        socket.join(`thread:${threadId}`);
      }
    });

    socket.on("presence:ping", async () => {
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { lastSeenAt: new Date() },
        });
      }
    });
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error("Socket server has not been initialized.");
  }

  return io;
}

