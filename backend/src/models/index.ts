// src/models/index.ts
// Mongoose schemas replacing the Prisma schema

import mongoose, { Schema, Document, model } from "mongoose";

// ─── User ────────────────────────────────────────────────────────
export interface IUser extends Document {
  githubId: string;
  login: string;
  email?: string;
  avatarUrl?: string;
  accessToken: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  githubId:    { type: String, required: true, unique: true },
  login:       { type: String, required: true, unique: true },
  email:       { type: String },
  avatarUrl:   { type: String },
  accessToken: { type: String, required: true },
}, { timestamps: true });

export const User = model<IUser>("User", UserSchema);

// ─── Repository ──────────────────────────────────────────────────
export interface IRepository extends Document {
  userId: mongoose.Types.ObjectId;
  githubId: number;
  fullName: string;
  name: string;
  owner: string;
  defaultBranch: string;
  isPrivate: boolean;
  indexed: boolean;
  indexedAt?: Date;
  clonePath?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RepositorySchema = new Schema<IRepository>({
  userId:        { type: Schema.Types.ObjectId, ref: "User", required: true },
  githubId:      { type: Number, required: true },
  fullName:      { type: String, required: true },
  name:          { type: String, required: true },
  owner:         { type: String, required: true },
  defaultBranch: { type: String, default: "main" },
  isPrivate:     { type: Boolean, default: false },
  indexed:       { type: Boolean, default: false },
  indexedAt:     { type: Date },
  clonePath:     { type: String },
}, { timestamps: true });

RepositorySchema.index({ userId: 1, githubId: 1 }, { unique: true });

export const Repository = model<IRepository>("Repository", RepositorySchema);

// ─── Indexing Job ─────────────────────────────────────────────────
export interface IIndexingJob extends Document {
  repositoryId: mongoose.Types.ObjectId;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  totalFiles?: number;
  indexedFiles: number;
  errorMessage?: string;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
}

const IndexingJobSchema = new Schema<IIndexingJob>({
  repositoryId: { type: Schema.Types.ObjectId, ref: "Repository", required: true },
  status:       { type: String, enum: ["PENDING","RUNNING","COMPLETED","FAILED"], default: "PENDING" },
  totalFiles:   { type: Number },
  indexedFiles: { type: Number, default: 0 },
  errorMessage: { type: String },
  startedAt:    { type: Date },
  completedAt:  { type: Date },
}, { timestamps: true });

export const IndexingJob = model<IIndexingJob>("IndexingJob", IndexingJobSchema);

// ─── Debug Session ────────────────────────────────────────────────
export interface IDebugSession extends Document {
  userId: mongoose.Types.ObjectId;
  repositoryId: mongoose.Types.ObjectId;
  errorMessage: string;
  githubIssueUrl?: string;
  status: "PENDING" | "ANALYZING" | "COMPLETED" | "FAILED" | "PR_CREATED";
  rootCause?: string;
  explanation?: string;
  suggestedFix?: string;
  patch?: string;
  branchName?: string;
  prUrl?: string;
  prNumber?: number;
  createdAt: Date;
  updatedAt: Date;
}

const DebugSessionSchema = new Schema<IDebugSession>({
  userId:         { type: Schema.Types.ObjectId, ref: "User", required: true },
  repositoryId:   { type: Schema.Types.ObjectId, ref: "Repository", required: true },
  errorMessage:   { type: String, required: true },
  githubIssueUrl: { type: String },
  status:         { type: String, enum: ["PENDING","ANALYZING","COMPLETED","FAILED","PR_CREATED"], default: "PENDING" },
  rootCause:      { type: String },
  explanation:    { type: String },
  suggestedFix:   { type: String },
  patch:          { type: String },
  branchName:     { type: String },
  prUrl:          { type: String },
  prNumber:       { type: Number },
}, { timestamps: true });

export const DebugSession = model<IDebugSession>("DebugSession", DebugSessionSchema);
