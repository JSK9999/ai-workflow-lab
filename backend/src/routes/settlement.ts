import { Router, Request, Response } from "express";
import prisma from "../utils/db";
import auth from "../middleware/auth";
import adminGuard from "../middleware/adminGuard";
import {
  generateMonthlySettlement,
  confirmSettlement,
  getSettlementSummary,
} from "../services/settlement";
import { sendEmail } from "../utils/mailer";

const router = Router();
router.use(auth, adminGuard);

function parseYearMonth(req: Request): { year: number; month: number } | null {
  const year = Number(req.query.year ?? req.body?.year);
  const month = Number(req.query.month ?? req.body?.month);
  if (!Number.isInteger(year) || !Number.isInteger(month)) return null;
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
  return { year, month };
}

router.get("/", async (req: Request, res: Response) => {
  const params = parseYearMonth(req);
  if (!params) { res.status(400).json({ error: "Valid year and month required" }); return; }
  const items = await generateMonthlySettlement(params.year, params.month);
  const uniqueEmployees = new Set(items.map((i) => i.employeeId));
  const totalAmount = items.reduce((sum, i) => sum + i.subsidyAmount, 0);
  res.json({
    settlements: items,
    summary: { totalAmount, employeeCount: uniqueEmployees.size },
  });
});

router.get("/confirmed", async (req: Request, res: Response) => {
  const params = parseYearMonth(req);
  if (!params) { res.status(400).json({ error: "Valid year and month required" }); return; }
  const start = new Date(params.year, params.month - 1, 1);
  const end = new Date(params.year, params.month, 1);

  const records = await prisma.usageHistory.findMany({
    where: {
      actuallyUsed: true,
      settled: true,
      allocation: { checkInDate: { gte: start, lt: end } },
    },
    include: {
      allocation: { include: { resort: true } },
      employee: true,
    },
  });

  const MS_PER_DAY = 86_400_000;
  const items = records.map((r) => {
    const nights = Math.max(1, Math.round((r.allocation.checkOutDate.getTime() - r.allocation.checkInDate.getTime()) / MS_PER_DAY));
    return {
      usageId: r.id,
      employeeName: r.employee.name,
      employeeNumber: r.employee.employeeNumber,
      department: r.employee.department,
      resortName: r.allocation.resort?.name ?? "",
      checkInDate: r.allocation.checkInDate.toISOString().slice(0, 10),
      checkOutDate: r.allocation.checkOutDate.toISOString().slice(0, 10),
      nights,
      subsidyAmount: r.subsidyAmount,
      settledAt: r.settledAt?.toISOString() ?? "",
    };
  });

  const totalAmount = items.reduce((sum, i) => sum + i.subsidyAmount, 0);
  res.json({ settlements: items, summary: { totalAmount, employeeCount: items.length } });
});

router.post("/confirm", async (req: Request, res: Response) => {
  const { usageIds } = req.body ?? {};
  if (!Array.isArray(usageIds) || usageIds.length === 0) {
    res.status(400).json({ error: "usageIds array required" });
    return;
  }
  if (usageIds.some((id: unknown) => typeof id !== "string")) {
    res.status(400).json({ error: "All usageIds must be strings" });
    return;
  }
  const result = await confirmSettlement(usageIds);
  res.json(result);
});

router.post("/send-to-finance", async (req: Request, res: Response) => {
  const params = parseYearMonth(req);
  if (!params) { res.status(400).json({ error: "Valid year and month required" }); return; }
  const summary = await getSettlementSummary(params.year, params.month);
  const financeEmail = process.env.FINANCE_EMAIL ?? "";
  if (!financeEmail) {
    res.status(500).json({ error: "FINANCE_EMAIL not configured" });
    return;
  }
  const subject = `Settlement Summary: ${params.year}-${String(params.month).padStart(2, "0")}`;
  const body = `<h2>Monthly Settlement</h2><p>Employees: ${summary.employeeCount}, Total: ${summary.totalAmount}</p>`;
  const sent = await sendEmail(financeEmail, subject, body);
  if (!sent) {
    res.status(500).json({ error: "Failed to send email to finance" });
    return;
  }
  res.json({ message: "Settlement summary sent to finance", summary });
});

export default router;
