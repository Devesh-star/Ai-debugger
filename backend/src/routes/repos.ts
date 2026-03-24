// src/routes/repos.ts
import { Router, Request, Response } from "express";
import { Octokit } from "@octokit/rest";
import { z } from "zod";
import { User, Repository, IndexingJob } from "../models";
import { indexingQueue } from "../workers/indexingWorker";
import { logger } from "../utils/logger";

export const repoRouter = Router();

// List GitHub repos
repoRouter.get("/github", async (req: Request, res: Response) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  const octokit = new Octokit({ auth: user.accessToken });
  const { data } = await octokit.rest.repos.listForAuthenticatedUser({ sort: "updated", per_page: 100, type: "all" });
  res.json(data.map(r => ({ id: r.id, fullName: r.full_name, name: r.name, owner: r.owner.login, isPrivate: r.private, defaultBranch: r.default_branch, language: r.language, description: r.description })));
});

// List indexed repos
repoRouter.get("/", async (req: Request, res: Response) => {
  const repos = await Repository.find({ userId: req.userId }).sort({ updatedAt: -1 }).lean();
  const result = await Promise.all(repos.map(async (r) => {
    const job = await IndexingJob.findOne({ repositoryId: r._id }).sort({ createdAt: -1 }).lean();
    return { ...r, id: r._id, indexingJobs: job ? [{ ...job, id: job._id }] : [] };
  }));
  res.json(result);
});

// Add repo
const AddRepoSchema = z.object({
  githubId: z.number(), fullName: z.string(), name: z.string(),
  owner: z.string(), defaultBranch: z.string().default("main"), isPrivate: z.boolean().default(false),
});

repoRouter.post("/", async (req: Request, res: Response) => {
  const parsed = AddRepoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const data = parsed.data;

  const repo = await Repository.findOneAndUpdate(
    { userId: req.userId, githubId: data.githubId },
    { ...data, userId: req.userId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const job = await IndexingJob.create({ repositoryId: repo._id, status: "PENDING" });

  await indexingQueue.add("index-repo", { jobId: job._id.toString(), repoId: repo._id.toString(), userId: req.userId }, { jobId: job._id.toString(), attempts: 3 });

  res.status(201).json({ repo: { ...repo.toObject(), id: repo._id }, job: { ...job.toObject(), id: job._id } });
});

// Get status
repoRouter.get("/:repoId/status", async (req: Request, res: Response) => {
  const repo = await Repository.findOne({ _id: req.params.repoId, userId: req.userId }).lean();
  if (!repo) return res.status(404).json({ error: "Repository not found" });
  const job = await IndexingJob.findOne({ repositoryId: repo._id }).sort({ createdAt: -1 }).lean();
  res.json({ ...repo, id: repo._id, indexingJobs: job ? [{ ...job, id: job._id }] : [] });
});

// Re-index
repoRouter.post("/:repoId/reindex", async (req: Request, res: Response) => {
  const repo = await Repository.findOne({ _id: req.params.repoId, userId: req.userId });
  if (!repo) return res.status(404).json({ error: "Repository not found" });
  await Repository.updateOne({ _id: repo._id }, { indexed: false, indexedAt: null });
  const job = await IndexingJob.create({ repositoryId: repo._id, status: "PENDING" });
  await indexingQueue.add("index-repo", { jobId: job._id.toString(), repoId: repo._id.toString(), userId: req.userId }, { jobId: job._id.toString() });
  res.json({ message: "Re-indexing started", jobId: job._id });
});
