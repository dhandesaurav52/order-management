import { prisma } from "../lib/prisma";
import { publishSignal } from "./notification.service";

let schedulerStarted = false;

export function startSignalScheduler() {
  if (schedulerStarted) {
    return;
  }

  schedulerStarted = true;

  setInterval(async () => {
    const dueSignals = await prisma.signal.findMany({
      where: {
        status: "SCHEDULED",
        scheduledFor: {
          lte: new Date(),
        },
      },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    for (const signal of dueSignals) {
      const published = await prisma.signal.update({
        where: { id: signal.id },
        data: {
          status: "RUNNING",
          publishedAt: new Date(),
        },
        include: {
          createdBy: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      });

      await publishSignal(published);
    }
  }, 15000);
}

