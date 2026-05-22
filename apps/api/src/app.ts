import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { authRoutes } from "./modules/auth/auth.routes";
import { signalRoutes } from "./modules/signals/signal.routes";
import { adminRoutes } from "./modules/admin/admin.routes";
import { userRoutes } from "./modules/users/user.routes";
import { chatRoutes } from "./modules/chat/chat.routes";
import { contentRoutes } from "./modules/content/content.routes";
import { subscriptionRoutes } from "./modules/subscriptions/subscription.routes";
import { aiRoutes } from "./modules/ai/ai.routes";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/error";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
      credentials: true,
    }),
  );
  app.use(helmet());
  app.use(morgan("dev"));
  app.use(express.json({ limit: "4mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use("/uploads", express.static(env.UPLOAD_DIR));

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "signalx-pro-api",
      now: new Date().toISOString(),
    });
  });

  app.use("/auth", authRoutes);
  app.use("/signals", signalRoutes);
  app.use("/admin", adminRoutes);
  app.use("/users", userRoutes);
  app.use("/chat", chatRoutes);
  app.use("/content", contentRoutes);
  app.use("/subscriptions", subscriptionRoutes);
  app.use("/ai", aiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

