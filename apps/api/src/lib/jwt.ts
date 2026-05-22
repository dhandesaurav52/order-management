import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

export interface AuthPayload {
  sub: string;
  role: "USER" | "ADMIN";
  email: string;
}

export function signAccessToken(payload: AuthPayload) {
  const expiresIn = env.JWT_EXPIRES_IN as SignOptions["expiresIn"];

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn,
  });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_SECRET) as AuthPayload;
}
