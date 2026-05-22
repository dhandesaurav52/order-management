import { PrismaClient } from "@prisma/client";

declare global {
  var __signalxPrisma: PrismaClient | undefined;
}

export const prisma =
  global.__signalxPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  global.__signalxPrisma = prisma;
}

