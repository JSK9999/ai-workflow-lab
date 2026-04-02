import cron from "node-cron";
import prisma from "./db";
import { notifyPenaltyWarning, sendPendingNotifications } from "../services/notification";

async function checkPenaltyWarnings(): Promise<void> {
  try {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 8);
    const start = new Date(targetDate.toISOString().slice(0, 10));
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const allocations = await prisma.roomAllocation.findMany({
      where: {
        checkInDate: { gte: start, lt: end },
        status: "RESERVED",
      },
      include: {
        reservations: {
          where: { status: "WON" },
          select: { employeeId: true },
        },
      },
    });

    for (const alloc of allocations) {
      for (const res of alloc.reservations) {
        await notifyPenaltyWarning(res.employeeId, alloc.id, 8);
      }
    }

    await sendPendingNotifications();
  } catch (error) {
    console.error("[Scheduler] Penalty warning check failed:", error);
  }
}

export function startScheduler(): void {
  // Daily at 09:00
  cron.schedule("0 9 * * *", () => {
    void checkPenaltyWarnings();
  });
  console.log("[Scheduler] Started - penalty warnings daily at 09:00");
}
