import { Router, Request, Response } from "express";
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
  res.json({ settlements: items });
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
