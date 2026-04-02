import { Router, Request, Response } from "express";
import prisma from "../utils/db";
import auth from "../middleware/auth";
import { ReservationStatus } from "../../generated/prisma";

const router = Router();
router.use(auth);

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

router.get("/resorts", async (_req: Request, res: Response) => {
  const resorts = await prisma.resort.findMany({ orderBy: { name: "asc" } });
  res.json(resorts);
});

router.get("/allocations", async (req: Request, res: Response) => {
  const month = req.query.month as string | undefined;
  if (!month || !MONTH_RE.test(month)) {
    res.status(400).json({ error: "month query required (YYYY-MM)" });
    return;
  }
  const start = new Date(`${month}-01`);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);

  const allocations = await prisma.roomAllocation.findMany({
    where: { checkInDate: { gte: start, lt: end } },
    include: { resort: true },
    orderBy: { checkInDate: "asc" },
  });
  res.json(allocations);
});

router.post("/reservations", async (req: Request, res: Response) => {
  const { allocationId, secondChoiceId } = req.body ?? {};
  if (!allocationId || typeof allocationId !== "string") {
    res.status(400).json({ error: "allocationId is required" });
    return;
  }
  if (secondChoiceId && typeof secondChoiceId !== "string") {
    res.status(400).json({ error: "secondChoiceId must be a string" });
    return;
  }

  const allocation = await prisma.roomAllocation.findUnique({ where: { id: allocationId } });
  if (!allocation || allocation.status !== "AVAILABLE") {
    res.status(400).json({ error: "Allocation not available" });
    return;
  }

  const existing = await prisma.reservation.findFirst({
    where: { employeeId: req.employee!.id, allocationId, status: { not: ReservationStatus.CANCELLED } },
  });
  if (existing) {
    res.status(409).json({ error: "Already applied for this allocation" });
    return;
  }

  const reservation = await prisma.reservation.create({
    data: {
      employeeId: req.employee!.id,
      allocationId,
      secondChoiceId: secondChoiceId ?? null,
    },
  });
  res.status(201).json(reservation);
});

router.get("/reservations/my", async (req: Request, res: Response) => {
  const reservations = await prisma.reservation.findMany({
    where: { employeeId: req.employee!.id },
    include: { allocation: { include: { resort: true } } },
    orderBy: { appliedAt: "desc" },
  });
  res.json(reservations);
});

router.delete("/reservations/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const reservation = await prisma.reservation.findUnique({ where: { id } });
  if (!reservation || reservation.employeeId !== req.employee!.id) {
    res.status(404).json({ error: "Reservation not found" });
    return;
  }
  if (reservation.status !== ReservationStatus.PENDING) {
    res.status(400).json({ error: "Only PENDING reservations can be cancelled" });
    return;
  }

  const updated = await prisma.reservation.update({
    where: { id },
    data: { status: ReservationStatus.CANCELLED },
  });
  res.json(updated);
});

export default router;
