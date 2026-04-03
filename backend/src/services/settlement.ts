import prisma from "../utils/db";

const SUBSIDY_PER_NIGHT = 100_000;
const MS_PER_DAY = 86_400_000;

function calcNights(checkIn: Date, checkOut: Date): number {
  return Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / MS_PER_DAY));
}

export async function generateMonthlySettlement(year: number, month: number) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const records = await prisma.usageHistory.findMany({
    where: {
      actuallyUsed: true,
      settled: false,
      allocation: { checkInDate: { gte: start, lt: end } },
    },
    include: {
      allocation: { include: { resort: true } },
      employee: true,
    },
  });

  return records.map((r) => {
    const nights = calcNights(r.allocation.checkInDate, r.allocation.checkOutDate);
    return {
      usageId: r.id,
      employeeId: r.employeeId,
      employeeName: r.employee.name,
      employeeNumber: r.employee.employeeNumber,
      department: r.employee.department,
      resortName: r.allocation.resort?.name ?? "",
      checkInDate: r.allocation.checkInDate.toISOString().slice(0, 10),
      checkOutDate: r.allocation.checkOutDate.toISOString().slice(0, 10),
      nights,
      subsidyAmount: nights * SUBSIDY_PER_NIGHT,
    };
  });
}

export async function confirmSettlement(usageIds: string[]) {
  const now = new Date();
  const records = await prisma.usageHistory.findMany({
    where: { id: { in: usageIds }, settled: false },
    include: { allocation: true },
  });

  for (const r of records) {
    const nights = calcNights(r.allocation.checkInDate, r.allocation.checkOutDate);
    await prisma.usageHistory.update({
      where: { id: r.id },
      data: { settled: true, settledAt: now, subsidyAmount: nights * SUBSIDY_PER_NIGHT },
    });
  }

  return { settledCount: records.length };
}

export async function getSettlementSummary(year: number, month: number) {
  const items = await generateMonthlySettlement(year, month);
  const uniqueEmployees = new Set(items.map((i) => i.employeeId));
  const totalAmount = items.reduce((sum, i) => sum + i.subsidyAmount, 0);
  return { totalAmount, employeeCount: uniqueEmployees.size, details: items };
}
