import nodemailer from "nodemailer";
import { env } from "../config/env";

let transporter: nodemailer.Transporter | null = null;

if (env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

export async function sendEmail(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  if (!transporter) {
    console.info(`[mail:dev] ${options.subject} -> ${options.to}`);
    console.info(options.text);
    return;
  }

  await transporter.sendMail({
    from: env.SMTP_FROM ?? "SignalX Pro <no-reply@signalxpro.com>",
    ...options,
  });
}

