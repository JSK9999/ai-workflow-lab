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
  const price = Math.round(Number(pricePerNight));
  if (!Number.isFinite(price) || price < 0 || price > 2_000_000_000) {
    res.status(400).json({ error: "Invalid price value" });
    return;
  }
  const alloc = await prisma.roomAllocation.create({
    data: { resortId, checkInDate: new Date(checkInDate), checkOutDate: new Date(checkOutDate), roomType, pricePerNight: price },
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
    include: { winner: { select: { id: true, name: true, email: true } }, allocation: { include: { resort: true } } },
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

// === 이용 확인 ===

// 당첨자 목록 (체크아웃 지난 건) - 이용 확인용
router.get("/usage", async (req: Request, res: Response) => {
  const month = req.query.month as string;
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    res.status(400).json({ error: "month query required (YYYY-MM)" });
    return;
  }
  const start = new Date(`${month}-01`);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);

  const results = await prisma.lotteryResult.findMany({
    where: {
      allocation: {
        checkInDate: { gte: start, lt: end },
        status: "RESERVED",
      },
    },
    include: {
      winner: { select: { id: true, name: true, email: true, department: true, employeeNumber: true } },
      allocation: { include: { resort: true } },
    },
    orderBy: { decidedAt: "asc" },
  });

  // 기존 usage_history 가져오기
  const usageMap = new Map<string, { id: string; actuallyUsed: boolean }>();
  for (const r of results) {
    const usage = await prisma.usageHistory.findFirst({
      where: { employeeId: r.winnerId, allocationId: r.allocationId },
    });
    if (usage) usageMap.set(`${r.winnerId}-${r.allocationId}`, { id: usage.id, actuallyUsed: usage.actuallyUsed });
  }

  const list = results.map((r) => {
    const key = `${r.winnerId}-${r.allocationId}`;
    const usage = usageMap.get(key);
    const checkIn = new Date(r.allocation.checkInDate);
    const checkOut = new Date(r.allocation.checkOutDate);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / 86400000);
    return {
      lotteryResultId: r.id,
      allocationId: r.allocationId,
      winner: r.winner,
      resort: r.allocation.resort?.name,
      checkInDate: r.allocation.checkInDate,
      checkOutDate: r.allocation.checkOutDate,
      nights,
      usageId: usage?.id ?? null,
      actuallyUsed: usage?.actuallyUsed ?? false,
    };
  });

  res.json(list);
});

// 이용 여부 토글
router.post("/usage/toggle", async (req: Request, res: Response) => {
  const { employeeId, allocationId, actuallyUsed } = req.body ?? {};
  if (!employeeId || !allocationId || typeof actuallyUsed !== "boolean") {
    res.status(400).json({ error: "employeeId, allocationId, actuallyUsed required" });
    return;
  }

  const existing = await prisma.usageHistory.findFirst({
    where: { employeeId, allocationId },
  });

  const allocation = await prisma.roomAllocation.findUnique({ where: { id: allocationId } });
  if (!allocation) {
    res.status(404).json({ error: "Allocation not found" });
    return;
  }

  const checkIn = new Date(allocation.checkInDate);
  const checkOut = new Date(allocation.checkOutDate);
  const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / 86400000);
  const subsidy = nights * 100000;

  if (existing) {
    const updated = await prisma.usageHistory.update({
      where: { id: existing.id },
      data: { actuallyUsed, subsidyAmount: actuallyUsed ? subsidy : 0 },
    });
    res.json(updated);
  } else {
    const created = await prisma.usageHistory.create({
      data: { employeeId, allocationId, actuallyUsed, subsidyAmount: actuallyUsed ? subsidy : 0 },
    });
    res.status(201).json(created);
  }
});

// === 리조트 관리 ===

router.get("/resorts", async (_req: Request, res: Response) => {
  const list = await prisma.resort.findMany({ orderBy: { name: "asc" } });
  res.json(list);
});

router.post("/resorts", async (req: Request, res: Response) => {
  const { name, description, imageUrl, location, locationUrl, attractions, attractionImage } = req.body ?? {};
  if (!name) { res.status(400).json({ error: "name is required" }); return; }
  const resort = await prisma.resort.create({
    data: { name, description, imageUrl, location, locationUrl, attractions, attractionImage },
  });
  res.status(201).json(resort);
});

router.put("/resorts/:id", async (req: Request, res: Response) => {
  const { name, description, imageUrl, location, locationUrl, attractions, attractionImage, cancellationDays } = req.body ?? {};
  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (description !== undefined) data.description = description;
  if (imageUrl !== undefined) data.imageUrl = imageUrl;
  if (location !== undefined) data.location = location;
  if (locationUrl !== undefined) data.locationUrl = locationUrl;
  if (attractions !== undefined) data.attractions = attractions;
  if (attractionImage !== undefined) data.attractionImage = attractionImage;
  if (cancellationDays !== undefined) data.cancellationDays = Number(cancellationDays);
  const resort = await prisma.resort.update({ where: { id: String(req.params.id) }, data });
  res.json(resort);
});

router.delete("/resorts/:id", async (req: Request, res: Response) => {
  try {
    await prisma.resort.delete({ where: { id: String(req.params.id) } });
    res.json({ deleted: true });
  } catch {
    res.status(400).json({ error: "삭제 불가 (배정된 객실이 있습니다)" });
  }
});

export default router;
