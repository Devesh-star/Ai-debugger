// src/index.ts
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";

import { authRouter } from "./routes/auth";
import { repoRouter } from "./routes/repos";
import { debugRouter } from "./routes/debug";
import { prRouter } from "./routes/pullrequests";
import { errorHandler } from "./middleware/errorHandler";
import { authenticate } from "./middleware/authenticate";
import { logger } from "./utils/logger";
import { startWorkers } from "./workers";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
app.use(morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }));
app.use(rateLimit({ windowMs: 60_000, max: 100, standardHeaders: true, legacyHeaders: false }));

app.use("/api/auth", authRouter);
app.use("/api/repos", authenticate, repoRouter);
app.use("/api/debug", authenticate, debugRouter);
app.use("/api/pr", authenticate, prRouter);

app.get("/health", (_req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));
app.use(errorHandler);

async function main() {
  const mongoUrl = process.env.MONGODB_URL || "mongodb://localhost:27017/github_debugger";
  await mongoose.connect(mongoUrl);
  logger.info("MongoDB connected");

  await startWorkers();

  app.listen(PORT, () => logger.info(`Backend API running on port ${PORT}`));
}

main().catch((err) => { logger.error("Startup failed:", err); process.exit(1); });

process.on("SIGTERM", async () => { await mongoose.disconnect(); process.exit(0); });
