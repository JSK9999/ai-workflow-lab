import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../utils/db";
import auth from "../middleware/auth";
import adminGuard from "../middleware/adminGuard";
import { AllocationStatus } from "../../generated/prisma";
import { runLottery } from "../services/lottery";
import { notifyLotteryResult } from "../services/notification";

const router = Router();
router.use(auth, adminGuard);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPLOYEE_SELECT = { id: true, email: true, name: true, department: true, employeeNumber: true, isActive: true, isAdmin: true };

function isValidDate(s: string): boolean {
  return !isNaN(Date.parse(s));
}

router.post("/allocations", async (req: Request, res: Response) => {
  const { resortId, checkInDate, checkOutDate, roomType, pricePerNight } = req.body ?? {};
  if (!resortId || !checkInDate || !checkOutDate || !roomType || pricePerNight == null) {
    res.status(400).json({ error: "resortId, checkInDate, checkOutDate, roomType, pricePerNight required" });
    return;
  }
  if (!isValidDate(checkInDate) || !isValidDate(checkOutDate)) {
    res.status(400).json({ error: "Invalid date format" });
    return;
  }
  if (new Date(checkInDate) >= new Date(checkOutDate)) {
    res.status(400).json({ error: "checkInDate must be before checkOutDate" });
    return;
  }
  const alloc = await prisma.roomAllocation.create({
    data: { resortId, checkInDate: new Date(checkInDate), checkOutDate: new Date(checkOutDate), roomType, pricePerNight: Number(pricePerNight) },
  });
  res.status(201).json(alloc);
});

router.put("/allocations/:id", async (req: Request, res: Response) => {
  const { checkInDate, checkOutDate, roomType, pricePerNight, status } = req.body ?? {};
  const data: Record<string, unknown> = {};
  if (checkInDate) data.checkInDate = new Date(checkInDate);
  if (checkOutDate) data.checkOutDate = new Date(checkOutDate);
  if (roomType) data.roomType = roomType;
  if (pricePerNight != null) data.pricePerNight = Number(pricePerNight);
  if (status) {
    if (!Object.values(AllocationStatus).includes(status)) {
      res.status(400).json({ error: "Invalid status value" });
      return;
    }
    data.status = status;
  }
  const alloc = await prisma.roomAllocation.update({ where: { id: String(req.params.id) }, data });
  res.json(alloc);
});

router.post("/lottery/run", async (req: Request, res: Response) => {
  const { allocationId } = req.body ?? {};
  if (!allocationId || typeof allocationId !== "string") {
    res.status(400).json({ error: "allocationId is required" });
    return;
  }
  try {
    res.json(await runLottery(allocationId));
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : "Lottery failed" });
  }
});

router.get("/lottery/results", async (_req: Request, res: Response) => {
  const results = await prisma.lotteryResult.findMany({
    include: { winner: { select: { id: true, name: true, email: true } }, allocation: true },
    orderBy: { decidedAt: "desc" },
  });
  res.json(results);
});

router.post("/lottery/confirm", async (req: Request, res: Response) => {
  const { lotteryResultId } = req.body ?? {};
  if (!lotteryResultId || typeof lotteryResultId !== "string") {
    res.status(400).json({ error: "lotteryResultId is required" });
    return;
  }
  const lr = await prisma.lotteryResult.findUnique({ where: { id: lotteryResultId } });
  if (!lr) {
    res.status(404).json({ error: "Lottery result not found" });
    return;
  }
  await notifyLotteryResult(lr.winnerId, lr.allocationId);
  res.json({ confirmed: true, notified: lr.winnerId });
});

router.get("/employees", async (_req: Request, res: Response) => {
  res.json(await prisma.employee.findMany({ select: EMPLOYEE_SELECT, orderBy: { name: "asc" } }));
});

router.post("/employees", async (req: Request, res: Response) => {
  const { email, name, department, employeeNumber, password, isAdmin } = req.body ?? {};
  if (!email || !EMAIL_RE.test(email) || !name || !department || !employeeNumber || !password) {
    res.status(400).json({ error: "email, name, department, employeeNumber, password required" });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const emp = await prisma.employee.create({
    data: { email, name, department, employeeNumber, passwordHash, isAdmin: !!isAdmin },
  });
  const { passwordHash: _h, ...safe } = emp;
  res.status(201).json(safe);
});

router.put("/employees/:id", async (req: Request, res: Response) => {
  const { name, department, isActive, isAdmin, password } = req.body ?? {};
  const data: Record<string, unknown> = {};
  if (name) data.name = name;
  if (department) data.department = department;
  if (isActive !== undefined) data.isActive = isActive;
  if (isAdmin !== undefined) data.isAdmin = isAdmin;
  if (password) data.passwordHash = await bcrypt.hash(password, 12);
  const emp = await prisma.employee.update({ where: { id: String(req.params.id) }, data });
  const { passwordHash: _h, ...safe } = emp;
  res.json(safe);
});

export default router;
