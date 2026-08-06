// src/workers/indexingWorker.ts
import { Queue, Worker, Job } from "bullmq";
import axios from "axios";
import simpleGit from "simple-git";
import * as path from "path";
import * as fs from "fs/promises";
import { Repository, IndexingJob, User } from "../models";
import { logger } from "../utils/logger";

const REDIS_URL = process.env.REDIS_URL;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";
const REPO_STORAGE_PATH = process.env.REPO_STORAGE_PATH || "/tmp/repos";

let indexingQueue: Queue | null = null;
let useRedis = false;

if (REDIS_URL) {
  try {
    const url = new URL(REDIS_URL);
    const redisConn = {
      host: url.hostname,
      port: parseInt(url.port || "6379", 10),
      username: url.username || undefined,
      password: url.password || undefined,
    };
    indexingQueue = new Queue("repo-indexing", {
      connection: redisConn,
      defaultJobOptions: { removeOnComplete: 50, removeOnFail: 100 },
    });
    useRedis = true;
  } catch (err) {
    logger.warn("Invalid REDIS_URL provided. Falling back to direct in-memory background execution.");
  }
}

export async function processIndexingTask(jobId: string, repoId: string, userId: string) {
  try {
    await IndexingJob.updateOne({ _id: jobId }, { status: "RUNNING", startedAt: new Date() });

    const repo = await Repository.findById(repoId);
    if (!repo) throw new Error(`Repository ${repoId} not found`);

    const user = await User.findById(userId);
    if (!user) throw new Error(`User ${userId} not found`);

    const cloneDir = path.join(REPO_STORAGE_PATH, repo.owner, repo.name);
    await fs.mkdir(cloneDir, { recursive: true });

    const git = simpleGit();
    const isCloned = await fs.access(path.join(cloneDir, ".git")).then(() => true).catch(() => false);

    if (isCloned) {
      await simpleGit(cloneDir).pull();
    } else {
      const cloneUrl = `https://x-access-token:${user.accessToken}@github.com/${repo.fullName}.git`;
      await git.clone(cloneUrl, cloneDir, ["--depth", "1"]);
    }

    await Repository.updateOne({ _id: repoId }, { clonePath: cloneDir });

    const files = await collectCodeFiles(cloneDir);
    await IndexingJob.updateOne({ _id: jobId }, { totalFiles: files.length });

    await axios.post(`${AI_SERVICE_URL}/index`, {
      repo_id: repoId,
      repo_full_name: repo.fullName,
      files: files.map(f => ({ path: f.relativePath, content: f.content })),
    }, { timeout: 300_000 });

    await IndexingJob.updateOne({ _id: jobId }, { status: "COMPLETED", indexedFiles: files.length, completedAt: new Date() });
    await Repository.updateOne({ _id: repoId }, { indexed: true, indexedAt: new Date() });

    logger.info(`Indexed ${repo.fullName}: ${files.length} files`);
  } catch (error: any) {
    logger.error(`Indexing failed for job ${jobId}: ${error.message}`);
    await IndexingJob.updateOne({ _id: jobId }, { status: "FAILED", errorMessage: error.message }).catch(() => {});
  }
}

export async function triggerIndexingJob(jobId: string, repoId: string, userId: string) {
  if (useRedis && indexingQueue) {
    await indexingQueue.add("index-repo", { jobId, repoId, userId }, { jobId, attempts: 3 });
  } else {
    // Run asynchronously without blocking HTTP request response
    setImmediate(() => processIndexingTask(jobId, repoId, userId));
  }
}

export function createIndexingWorker(): Worker | null {
  if (!useRedis || !REDIS_URL) return null;
  try {
    const url = new URL(REDIS_URL);
    const redisConn = {
      host: url.hostname,
      port: parseInt(url.port || "6379", 10),
      username: url.username || undefined,
      password: url.password || undefined,
    };
    const worker = new Worker("repo-indexing", async (job: Job) => {
      const { jobId, repoId, userId } = job.data;
      await processIndexingTask(jobId, repoId, userId);
    }, { connection: redisConn, concurrency: 3 });

    worker.on("failed", async (job, error) => {
      if (!job) return;
      await IndexingJob.updateOne({ _id: job.data.jobId }, { status: "FAILED", errorMessage: error.message }).catch(() => {});
    });

    return worker;
  } catch (e) {
    return null;
  }
}

const IGNORED = new Set(["node_modules", ".git", ".next", "dist", "build", "__pycache__", ".venv", "venv"]);
const EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".py", ".java", ".go", ".rs", ".rb", ".php", ".cs", ".cpp", ".c", ".h", ".vue", ".svelte", ".html", ".css", ".scss", ".sql", ".sh", ".yaml", ".yml", ".json", ".md"]);

async function collectCodeFiles(rootDir: string) {
  const files: { relativePath: string; content: string }[] = [];
  async function walk(dir: string) {
    const entries = await fs.readdir(dir).catch(() => [] as string[]);
    for (const entry of entries) {
      if (IGNORED.has(entry)) continue;
      const fullPath = path.join(dir, entry);
      const stat = await fs.stat(fullPath).catch(() => null);
      if (!stat) continue;
      if (stat.isDirectory()) { await walk(fullPath); continue; }
      if (!EXTS.has(path.extname(entry).toLowerCase())) continue;
      if (stat.size > 100 * 1024) continue;
      const content = await fs.readFile(fullPath, "utf-8").catch(() => null);
      if (content) files.push({ relativePath: path.relative(rootDir, fullPath), content });
    }
  }
  await walk(rootDir);
  return files;
}

export async function startWorkers() {
  if (useRedis) {
    createIndexingWorker();
    logger.info("BullMQ Redis Workers started");
  } else {
    logger.info("Running in direct async indexing mode (No Redis required)");
  }
}
