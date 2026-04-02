import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../utils/db";

interface JwtPayload {
  employeeId: string;
}

const JWT_SECRET = process.env.JWT_SECRET ?? "";

export default async function auth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid token" });
    return;
  }

  try {
    const { employeeId } = jwt.verify(header.slice(7), JWT_SECRET) as JwtPayload;
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: {
        id: true,
        email: true,
        name: true,
        department: true,
        employeeNumber: true,
        isActive: true,
        isAdmin: true,
      },
    });

    if (!employee || !employee.isActive) {
      res.status(401).json({ error: "Invalid or inactive account" });
      return;
    }

    req.employee = employee;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}
