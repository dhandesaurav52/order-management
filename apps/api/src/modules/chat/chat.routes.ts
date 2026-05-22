import { Router } from "express";
import { z } from "zod";
import { asyncHandler, firstParam, HttpError } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { getIO } from "../../lib/socket";
import { serializeMessage, serializeThread } from "../../lib/serializers";
import { AuthenticatedRequest, requireAuth } from "../../middleware/auth";

export const chatRoutes = Router();

chatRoutes.use(requireAuth);

async function getThreadForUser(threadId: string, userId: string, isAdmin: boolean) {
  const thread = await prisma.chatThread.findUnique({
    where: { id: threadId },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      },
    },
  });

  if (!thread) {
    throw new HttpError(404, "Support thread not found.");
  }

  if (!isAdmin && thread.userId !== userId) {
    throw new HttpError(403, "You do not have access to this support thread.");
  }

  return thread;
}

chatRoutes.get(
  "/threads",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const isAdmin = req.user!.role === "ADMIN";
    const threads = await prisma.chatThread.findMany({
      where: isAdmin ? undefined : { userId: req.user!.id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });

    res.json({
      data: threads.map(serializeThread),
    });
  }),
);

chatRoutes.post(
  "/threads",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const input = z
      .object({
        subject: z.string().min(3).max(80),
        message: z.string().min(3).max(500),
      })
      .parse(req.body);

    const thread = await prisma.chatThread.create({
      data: {
        userId: req.user!.id,
        subject: input.subject,
        messages: {
          create: {
            senderId: req.user!.id,
            senderType: req.user!.role === "ADMIN" ? "ADMIN" : "USER",
            message: input.message,
          },
        },
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    getIO().to("role:ADMIN").emit("support:new-thread", serializeThread(thread));

    res.status(201).json({
      message: "Support thread created.",
      data: serializeThread(thread),
    });
  }),
);

chatRoutes.get(
  "/threads/:id/messages",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const threadId = firstParam(req.params.id, "thread id");
    await getThreadForUser(threadId, req.user!.id, req.user!.role === "ADMIN");

    const messages = await prisma.chatMessage.findMany({
      where: { threadId },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    res.json({
      data: messages.map(serializeMessage),
    });
  }),
);

chatRoutes.post(
  "/threads/:id/messages",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const threadId = firstParam(req.params.id, "thread id");
    const thread = await getThreadForUser(threadId, req.user!.id, req.user!.role === "ADMIN");
    const input = z.object({ message: z.string().min(2).max(500) }).parse(req.body);

    const message = await prisma.chatMessage.create({
      data: {
        threadId: thread.id,
        senderId: req.user!.id,
        senderType: req.user!.role === "ADMIN" ? "ADMIN" : "USER",
        message: input.message,
      },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    await prisma.chatThread.update({
      where: { id: thread.id },
      data: {
        status: req.user!.role === "ADMIN" ? "OPEN" : "PENDING",
      },
    });

    getIO().to(`thread:${thread.id}`).emit("chat:message", serializeMessage(message));
    getIO().to(`user:${thread.userId}`).emit("chat:message", serializeMessage(message));
    getIO().to("role:ADMIN").emit("chat:message", serializeMessage(message));

    res.status(201).json({
      message: "Message sent.",
      data: serializeMessage(message),
    });
  }),
);

chatRoutes.patch(
  "/threads/:id/status",
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const threadId = firstParam(req.params.id, "thread id");
    if (req.user!.role !== "ADMIN") {
      throw new HttpError(403, "Only admins can change thread status.");
    }

    const input = z.object({ status: z.enum(["OPEN", "PENDING", "CLOSED"]) }).parse(req.body);
    const thread = await prisma.chatThread.update({
      where: { id: threadId },
      data: { status: input.status },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    res.json({
      message: "Thread status updated.",
      data: serializeThread(thread),
    });
  }),
);
