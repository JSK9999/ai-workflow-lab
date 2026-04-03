import { NotificationType } from "../../generated/prisma";
import prisma from "../utils/db";
import { sendEmail } from "../utils/mailer";

export async function createNotification(
  employeeId: string,
  type: NotificationType,
  subject: string,
  body: string
) {
  return prisma.notification.create({
    data: { employeeId, type, subject, body },
  });
}

export async function sendPendingNotifications(): Promise<number> {
  const unsent = await prisma.notification.findMany({
    where: { isSent: false },
    include: { employee: { select: { email: true } } },
  });
  let sentCount = 0;
  for (const n of unsent) {
    const ok = await sendEmail(n.employee.email, n.subject, n.body);
    if (ok) {
      await prisma.notification.update({
        where: { id: n.id },
        data: { isSent: true, sentAt: new Date() },
      });
      sentCount++;
    }
  }
  return sentCount;
}

export async function notifyLotteryResult(winnerId: string, allocationId: string) {
  await createNotification(winnerId, "LOTTERY_RESULT",
    "[리조트 예약] 당첨 안내",
    `축하합니다! 리조트 예약 추첨에 당첨되셨습니다. (배정 ID: ${allocationId})`);
  await sendPendingNotifications();
}

export async function notifyWaitlistPromotion(employeeId: string, allocationId: string) {
  return createNotification(employeeId, "WAITLIST",
    "Waitlist: A Spot Opened Up",
    `A spot opened for allocation ${allocationId}. You have been promoted from the waitlist.`);
}

export async function notifyCancellation(employeeId: string, allocationId: string) {
  return createNotification(employeeId, "CANCELLATION",
    "Reservation Cancelled",
    `Your reservation for allocation ${allocationId} has been cancelled.`);
}

export async function notifyPenaltyWarning(employeeId: string, allocationId: string, daysLeft: number) {
  const body = `Reservation ${allocationId} checks in within ${daysLeft} days. Cancelling now may incur a penalty.`;
  return createNotification(employeeId, "PENALTY_WARNING", "Cancellation Penalty Warning", body);
}
