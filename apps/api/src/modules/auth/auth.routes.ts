import { randomUUID } from "crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import { cert, getApps, getApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { z } from "zod";
import { env } from "../../config/env";
import { sendEmail } from "../../lib/email";
import { asyncHandler, HttpError } from "../../lib/http";
import { signAccessToken } from "../../lib/jwt";
import { prisma } from "../../lib/prisma";
import { serializeUser } from "../../lib/serializers";
import { AuthenticatedRequest, requireAuth } from "../../middleware/auth";

export const authRoutes = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

authRoutes.use(authLimiter);

const registerSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  locale: z.string().default("en"),
  timezone: z.string().default("UTC"),
  referralCode: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(8),
  password: z.string().min(8).max(100),
});

const firebaseSchema = z.object({
  idToken: z.string().min(20),
});

function makeReferralCode(name: string) {
  return `${name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase()}${Math.floor(
    1000 + Math.random() * 9000,
  )}`;
}

async function ensureUniqueReferralCode(name: string) {
  let code = makeReferralCode(name);

  while (await prisma.user.findUnique({ where: { referralCode: code } })) {
    code = makeReferralCode(name);
  }

  return code;
}

function getFirebaseAdmin() {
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

  return getAuth(getApp());
}

authRoutes.post(
  "/register",
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body);
    const existingUser = await prisma.user.findUnique({ where: { email: input.email } });

    if (existingUser) {
      throw new HttpError(409, "An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const referralCode = await ensureUniqueReferralCode(input.fullName);

    const referredBy = input.referralCode
      ? await prisma.user.findUnique({ where: { referralCode: input.referralCode } })
      : null;

    const user = await prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        passwordHash,
        locale: input.locale,
        timezone: input.timezone,
        referralCode,
        referredById: referredBy?.id,
        subscription: {
          create: {
            plan: SubscriptionPlan.FREE,
            status: SubscriptionStatus.ACTIVE,
          },
        },
      },
      include: {
        subscription: true,
      },
    });

    const token = randomUUID();
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const verifyUrl = `${env.FRONTEND_URL}/login?verify=${token}`;
    await sendEmail({
      to: user.email,
      subject: "Verify your SignalX Pro account",
      text: `Welcome to SignalX Pro. Verify your email here: ${verifyUrl}`,
      html: `<p>Welcome to <strong>SignalX Pro</strong>.</p><p>Verify your email by clicking <a href="${verifyUrl}">this secure link</a>.</p>`,
    });

    const accessToken = signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    res.status(201).json({
      message: "Registration successful. Please verify your email.",
      data: {
        token: accessToken,
        user: serializeUser(user),
      },
    });
  }),
);

authRoutes.post(
  "/login",
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { subscription: true },
    });

    if (!user || !user.passwordHash) {
      throw new HttpError(401, "Invalid email or password.");
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new HttpError(401, "Invalid email or password.");
    }

    const accessToken = signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    res.json({
      message: "Login successful.",
      data: {
        token: accessToken,
        user: serializeUser(user),
      },
    });
  }),
);

authRoutes.post(
  "/verify-email",
  asyncHandler(async (req, res) => {
    const { token } = z.object({ token: z.string().min(8) }).parse(req.body);
    const verification = await prisma.verificationToken.findUnique({
      where: { token },
      include: { user: { include: { subscription: true } } },
    });

    if (!verification || verification.expiresAt < new Date()) {
      throw new HttpError(400, "Verification token is invalid or expired.");
    }

    await prisma.user.update({
      where: { id: verification.userId },
      data: { emailVerified: true },
    });

    await prisma.verificationToken.delete({ where: { token } });

    res.json({
      message: "Email verified successfully.",
      data: {
        user: serializeUser({
          ...verification.user,
          emailVerified: true,
        }),
      },
    });
  }),
);

authRoutes.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      const token = randomUUID();
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          token,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      const resetUrl = `${env.FRONTEND_URL}/forgot-password?token=${token}`;
      await sendEmail({
        to: user.email,
        subject: "Reset your SignalX Pro password",
        text: `Use this link to reset your password: ${resetUrl}`,
        html: `<p>Reset your password with <a href="${resetUrl}">this secure link</a>.</p>`,
      });
    }

    res.json({
      message: "If the account exists, a reset link has been sent.",
    });
  }),
);

authRoutes.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const input = resetPasswordSchema.parse(req.body);
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token: input.token },
    });

    if (!resetToken || resetToken.expiresAt < new Date()) {
      throw new HttpError(400, "Password reset token is invalid or expired.");
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    await prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash },
    });
    await prisma.passwordResetToken.delete({ where: { token: input.token } });

    res.json({
      message: "Password updated successfully.",
    });
  }),
);

authRoutes.post(
  "/firebase",
  asyncHandler(async (req, res) => {
    const { idToken } = firebaseSchema.parse(req.body);
    const adminAuth = getFirebaseAdmin();

    if (!adminAuth) {
      throw new HttpError(501, "Firebase authentication is not configured on the server.");
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = decoded.email;

    if (!email) {
      throw new HttpError(400, "Firebase account email is required.");
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ firebaseUid: decoded.uid }, { email }],
      },
      include: { subscription: true },
    });

    if (!user) {
      const referralCode = await ensureUniqueReferralCode(decoded.name ?? email);
      user = await prisma.user.create({
        data: {
          email,
          fullName: decoded.name ?? email.split("@")[0],
          firebaseUid: decoded.uid,
          emailVerified: true,
          avatarUrl: decoded.picture,
          locale: "en",
          timezone: "UTC",
          referralCode,
          subscription: {
            create: {
              plan: SubscriptionPlan.FREE,
              status: SubscriptionStatus.ACTIVE,
            },
          },
        },
        include: { subscription: true },
      });
    } else if (!user.firebaseUid) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          firebaseUid: decoded.uid,
          emailVerified: true,
          avatarUrl: decoded.picture ?? user.avatarUrl,
        },
        include: { subscription: true },
      });
    }

    const accessToken = signAccessToken({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    res.json({
      message: "Firebase login successful.",
      data: {
        token: accessToken,
        user: serializeUser(user),
      },
    });
  }),
);

authRoutes.get(
  "/me",
  requireAuth,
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

authRoutes.post(
  "/push-token",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { pushToken } = z.object({ pushToken: z.string().min(10) }).parse(req.body);

    await prisma.user.update({
      where: { id: req.user!.id },
      data: { pushToken },
    });

    res.json({
      message: "Push token registered.",
    });
  }),
);

