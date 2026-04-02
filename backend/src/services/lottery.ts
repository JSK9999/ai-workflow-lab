import prisma from "../utils/db";
import { ReservationStatus, AllocationStatus } from "../../generated/prisma";

interface Entry {
  reservationId: string; employeeId: string;
  isFirstChoice: boolean; usageCount: number; priority: number;
}

function priority(hasHistory: boolean, first: boolean): number {
  return hasHistory ? (first ? 3 : 4) : (first ? 1 : 2);
}

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export async function runLottery(allocationId: string) {
  return prisma.$transaction(async (tx) => {
    const allocation = await tx.roomAllocation.findUniqueOrThrow({
      where: { id: allocationId },
    });
    if (allocation.status !== AllocationStatus.AVAILABLE) {
      throw new Error("Allocation is not available for lottery");
    }

    const reservations = await tx.reservation.findMany({
      where: { allocationId, status: ReservationStatus.PENDING },
    });
    const secondChoiceRes = await tx.reservation.findMany({
      where: { secondChoiceId: allocationId, status: ReservationStatus.PENDING },
    });

    const entries: Entry[] = [];
    const seen = new Set<string>();
    for (const r of [...reservations, ...secondChoiceRes]) {
      const isFirst = r.allocationId === allocationId;
      if (seen.has(`${r.id}-${isFirst}`)) continue;
      seen.add(`${r.id}-${isFirst}`);
      const usageCount = await tx.usageHistory.count({ where: { employeeId: r.employeeId } });
      entries.push({
        reservationId: r.id, employeeId: r.employeeId,
        isFirstChoice: isFirst, usageCount, priority: priority(usageCount > 0, isFirst),
      });
    }

    if (entries.length === 0) throw new Error("No pending reservations for this allocation");

    const sorted = shuffle(entries).sort((a, b) => a.priority - b.priority);
    const [winner, ...losers] = sorted;

    await tx.reservation.update({ where: { id: winner.reservationId }, data: { status: ReservationStatus.WON } });
    for (const l of losers) {
      await tx.reservation.update({ where: { id: l.reservationId }, data: { status: ReservationStatus.LOST } });
    }

    const reason = `P${winner.priority}: ${winner.isFirstChoice ? "1st" : "2nd"} choice, ${winner.usageCount === 0 ? "no" : "has"} history`;
    const result = await tx.lotteryResult.create({
      data: { allocationId, winnerId: winner.employeeId, priorityReason: reason },
    });
    await tx.roomAllocation.update({ where: { id: allocationId }, data: { status: AllocationStatus.RESERVED } });

    for (let i = 0; i < losers.length; i++) {
      await tx.waitlist.create({ data: { allocationId, employeeId: losers[i].employeeId, priority: i + 1 } });
    }

    return { winner: result, waitlist: losers.map((l, i) => ({ ...l, rank: i + 1 })) };
  });
}
