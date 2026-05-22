import { existsSync, mkdirSync } from "fs";
import path from "path";
import multer from "multer";
import { randomUUID } from "crypto";
import { env } from "../config/env";

function ensureDir(folder: string) {
  if (!existsSync(folder)) {
    mkdirSync(folder, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, file, callback) => {
    const target = file.mimetype.startsWith("image/")
      ? path.join(env.UPLOAD_DIR, "images")
      : path.join(env.UPLOAD_DIR, "audio");

    ensureDir(target);
    callback(null, target);
  },
  filename: (_req, file, callback) => {
    const safeName = file.originalname.replace(/\s+/g, "-").toLowerCase();
    callback(null, `${Date.now()}-${randomUUID()}-${safeName}`);
  },
});

export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

