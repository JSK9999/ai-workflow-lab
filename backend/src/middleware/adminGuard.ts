import { Request, Response, NextFunction } from "express";

export default function adminGuard(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.employee?.isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}
