import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { verifyAccessToken } from "../lib/jwt";
import { HttpError } from "../lib/http";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: "USER" | "ADMIN";
    email: string;
  };
}

export async function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.replace("Bearer ", "") : undefined;

  if (!token) {
    return next(new HttpError(401, "Authentication required."));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
      email: payload.email,
    };

    await prisma.user.update({
      where: { id: payload.sub },
      data: { lastSeenAt: new Date() },
    });

    return next();
  } catch {
    return next(new HttpError(401, "Invalid or expired token."));
  }
}

export async function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.replace("Bearer ", "") : undefined;

  if (!token) {
    return next();
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
      email: payload.email,
    };
  } catch {
    req.user = undefined;
  }

  return next();
}

export function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "ADMIN") {
    return next(new HttpError(403, "Admin access required."));
  }

  return next();
}
