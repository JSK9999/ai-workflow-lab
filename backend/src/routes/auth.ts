import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../utils/db";
import authMiddleware from "../middleware/auth";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET ?? "";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};

  if (!email || !EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Valid email is required" });
    return;
  }
  if (!password || typeof password !== "string") {
    res.status(400).json({ error: "Password is required" });
    return;
  }

  const employee = await prisma.employee.findUnique({ where: { email } });
  if (!employee || !employee.isActive) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, employee.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = jwt.sign({ employeeId: employee.id }, JWT_SECRET, {
    expiresIn: "24h",
  });

  res.json({
    token,
    employee: {
      id: employee.id,
      email: employee.email,
      name: employee.name,
      department: employee.department,
      employeeNumber: employee.employeeNumber,
      isAdmin: employee.isAdmin,
    },
  });
});

router.post("/logout", (_req: Request, res: Response) => {
  res.json({ message: "Logged out successfully" });
});

router.get("/me", authMiddleware, (req: Request, res: Response) => {
  res.json({ employee: req.employee });
});

export default router;
