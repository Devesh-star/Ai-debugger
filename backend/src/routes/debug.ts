// src/routes/debug.ts
import { Router, Request, Response } from "express";
import { z } from "zod";
import axios from "axios";
import { Repository, DebugSession, User } from "../models";
import { logger } from "../utils/logger";

export const debugRouter = Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

const SubmitSchema = z.object({
  repositoryId: z.string(),
  errorMessage: z.string().min(10),
  githubIssueUrl: z.string().url().optional(),
  additionalContext: z.string().optional(),
});

debugRouter.post("/", async (req: Request, res: Response) => {
  const parsed = SubmitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { repositoryId, errorMessage, githubIssueUrl, additionalContext } = parsed.data;

  const repo = await Repository.findOne({ _id: repositoryId, userId: req.userId, indexed: true });
  if (!repo) return res.status(404).json({ error: "Repository not found or not yet indexed." });

  const session = await DebugSession.create({
    userId: req.userId, repositoryId, errorMessage, githubIssueUrl, status: "ANALYZING",
  });

  analyzeInBackground(session._id.toString(), repo.fullName, repo._id.toString(), errorMessage, additionalContext);

  res.status(202).json({ sessionId: session._id, status: "ANALYZING" });
});

async function analyzeInBackground(sessionId: string, repoFullName: string, repoId: string, errorMessage: string, additionalContext?: string) {
  try {
    const response = await axios.post(`${AI_SERVICE_URL}/analyze`, {
      session_id: sessionId,
      repo_full_name: repoFullName,
      error_message: errorMessage,
      additional_context: `REPO_ID:${repoId}\n${additionalContext || ""}`,
    }, { timeout: 120_000 });

    const { root_cause, explanation, fix, patch } = response.data;
    await DebugSession.updateOne({ _id: sessionId }, { rootCause: root_cause, explanation, suggestedFix: fix, patch, status: "COMPLETED" });
  } catch (error) {
    logger.error(`Analysis failed for session ${sessionId}:`, error);
    await DebugSession.updateOne({ _id: sessionId }, { status: "FAILED" });
  }
}

debugRouter.get("/", async (req: Request, res: Response) => {
  const sessions = await DebugSession.find({ userId: req.userId })
    .sort({ createdAt: -1 }).limit(50)
    .populate("repositoryId", "fullName name").lean();
  res.json(sessions.map(s => ({ ...s, id: s._id, repository: s.repositoryId })));
});

debugRouter.get("/:sessionId", async (req: Request, res: Response) => {
  const session = await DebugSession.findOne({ _id: req.params.sessionId, userId: req.userId })
    .populate("repositoryId", "fullName name").lean();
  if (!session) return res.status(404).json({ error: "Session not found" });
  res.json({ ...session, id: session._id, repository: session.repositoryId });
});

debugRouter.delete("/:sessionId", async (req: Request, res: Response) => {
  const session = await DebugSession.findOne({ _id: req.params.sessionId, userId: req.userId });
  if (!session) return res.status(404).json({ error: "Session not found" });
  await DebugSession.deleteOne({ _id: req.params.sessionId });
  res.json({ message: "Session deleted" });
});
