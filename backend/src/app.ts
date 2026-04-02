import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRouter from "./routes/auth";
import reservationRouter from "./routes/reservation";
import adminRouter from "./routes/admin";
import settlementRouter from "./routes/settlement";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api", reservationRouter);
app.use("/api/admin", adminRouter);
app.use("/api/admin/settlements", settlementRouter);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[Error]", err);
  res.status(500).json({ error: "Internal server error" });
});

export default app;
