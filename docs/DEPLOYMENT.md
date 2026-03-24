# Deployment & Operations Guide

## Table of Contents
1. [Local Development Setup](#local-development)
2. [GitHub OAuth App Setup](#github-oauth)
3. [Environment Configuration](#environment)
4. [Docker Deployment](#docker)
5. [Production Deployment (AWS)](#production-aws)
6. [Security Considerations](#security)
7. [Scalability Improvements](#scalability)
8. [API Reference](#api-reference)
9. [Troubleshooting](#troubleshooting)

---

## 1. Local Development Setup <a name="local-development"></a>

### Prerequisites
- Node.js 20+
- Python 3.11+
- Docker & Docker Compose
- Git

### Steps

```bash
# Clone the repository
git clone https://github.com/yourorg/github-debugger
cd github-debugger

# Copy environment file
cp .env.example .env
# → Edit .env with your credentials (see section 3)

# Start infrastructure only (postgres, redis, chromadb)
docker-compose up postgres redis chromadb -d

# ── Backend ──────────────────────────────────────────────────────
cd backend
npm install
npx prisma migrate dev --name init   # Creates tables
npx prisma generate                   # Generates client
npm run dev                           # Starts on :4000

# ── AI Service (separate terminal) ───────────────────────────────
cd ai-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# ── Frontend (separate terminal) ─────────────────────────────────
cd frontend
npm install
npm run dev                           # Starts on :3000
```

Open http://localhost:3000

---

## 2. GitHub OAuth App Setup <a name="github-oauth"></a>

1. Go to https://github.com/settings/developers
2. Click **"New OAuth App"**
3. Fill in:
   - **Application name**: `AI GitHub Debugger` (or any name)
   - **Homepage URL**: `http://localhost:3000` (or your production URL)
   - **Authorization callback URL**: `http://localhost:4000/api/auth/github/callback`
4. Click **"Register application"**
5. Copy **Client ID** → `GITHUB_CLIENT_ID` in `.env`
6. Generate a **Client Secret** → `GITHUB_CLIENT_SECRET` in `.env`

For production, create a separate OAuth app with your production domain.

---

## 3. Environment Configuration <a name="environment"></a>

```bash
# ─── Required ────────────────────────────────────────────────────
GITHUB_CLIENT_ID=          # From GitHub OAuth App
GITHUB_CLIENT_SECRET=      # From GitHub OAuth App
GITHUB_CALLBACK_URL=http://localhost:4000/api/auth/github/callback
JWT_SECRET=                # Min 32 chars, run: openssl rand -hex 32
OPENAI_API_KEY=            # sk-... from platform.openai.com

# ─── Optional (defaults shown) ───────────────────────────────────
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/github_debugger
REDIS_URL=redis://localhost:6379
AI_SERVICE_URL=http://localhost:8000
CHROMA_HOST=localhost
CHROMA_PORT=8001
REPO_STORAGE_PATH=/tmp/repos
NODE_ENV=development
```

### Using DeepSeek instead of OpenAI

DeepSeek is API-compatible with OpenAI. In `ai-service/app/services/analysis_service.py`:

```python
# Replace ChatOpenAI with:
from langchain_openai import ChatOpenAI

self.llm = ChatOpenAI(
    model="deepseek-chat",
    openai_api_key=os.getenv("DEEPSEEK_API_KEY"),
    openai_api_base="https://api.deepseek.com/v1",
    temperature=0.1,
    max_tokens=4096,
)
```

For embeddings with DeepSeek, you'll still need OpenAI embeddings OR use a local model:
```python
# Local embeddings with sentence-transformers:
from langchain_community.embeddings import HuggingFaceEmbeddings
self.embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
```

---

## 4. Docker Deployment <a name="docker"></a>

```bash
# Build and start all services
docker-compose up --build

# Start in background
docker-compose up --build -d

# View logs
docker-compose logs -f backend
docker-compose logs -f ai-service

# Stop all
docker-compose down

# Full reset (destroys volumes/data)
docker-compose down -v
```

### Service URLs when running via Docker

| Service    | URL                        |
|------------|----------------------------|
| Frontend   | http://localhost:3000      |
| Backend    | http://localhost:4000      |
| AI Service | http://localhost:8000/docs |
| ChromaDB   | http://localhost:8001      |

The FastAPI AI service has built-in Swagger docs at `/docs`.

---

## 5. Production Deployment (AWS) <a name="production-aws"></a>

### Recommended Architecture

```
CloudFront CDN
    └── ALB (Application Load Balancer)
         ├── ECS Fargate: frontend (Next.js)
         ├── ECS Fargate: backend (Express)
         └── ECS Fargate: ai-service (FastAPI)

RDS PostgreSQL (Multi-AZ)
ElastiCache Redis (Cluster mode)
Pinecone (managed vector DB, replaces ChromaDB)
S3 (repo storage, replaces /tmp/repos)
EFS (shared filesystem for cloned repos)
```

### Switching to Pinecone (production vector DB)

Replace `ChromaService` with the Pinecone client:

```python
# pip install pinecone-client
import pinecone

pinecone.init(api_key=os.getenv("PINECONE_API_KEY"), environment="us-east-1-aws")
index = pinecone.Index("github-debugger")

# Upsert
index.upsert(vectors=[(id, embedding, metadata) for ...])

# Query
results = index.query(vector=query_embedding, top_k=10, include_metadata=True)
```

### Repo storage on S3 + EFS

For multi-instance deployments, replace local `/tmp/repos` with EFS:
- Mount EFS at `/mnt/repos` on all ECS tasks
- Set `REPO_STORAGE_PATH=/mnt/repos`
- All instances share the same cloned repository files

### CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      - name: Build and push Docker images
        run: |
          aws ecr get-login-password | docker login --username AWS --password-stdin $ECR_REGISTRY
          docker build -t $ECR_REGISTRY/debugger-backend ./backend
          docker push $ECR_REGISTRY/debugger-backend
          # ... repeat for frontend and ai-service
      - name: Deploy to ECS
        run: aws ecs update-service --cluster prod --service debugger --force-new-deployment
```

---

## 6. Security Considerations <a name="security"></a>

### Critical Security Items

#### 1. Encrypt GitHub Access Tokens at Rest

The current implementation stores GitHub access tokens in plaintext in PostgreSQL.
**In production, always encrypt:**

```typescript
// backend/src/utils/crypto.ts
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY!, "hex"); // 32 bytes
const ALGORITHM = "aes-256-gcm";

export function encrypt(text: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decrypt(encryptedText: string): string {
  const [ivHex, authTagHex, dataHex] = encryptedText.split(":");
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const decipher = createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
  return decrypted.toString("utf8");
}
```

Then in auth route: `accessToken: encrypt(access_token)`.
And when reading: `const token = decrypt(user.accessToken)`.

#### 2. JWT Token Blocklist (Logout)

Add a Redis-based blocklist for proper logout:

```typescript
// Check blocklist on every request in authenticate.ts
const blocklisted = await redis.get(`blocked_token:${tokenId}`);
if (blocklisted) return res.status(401).json({ error: "Token revoked" });

// On logout, add to blocklist until expiry
await redis.setex(`blocked_token:${jwtPayload.jti}`, 7 * 24 * 3600, "1");
```

Add `jti` (JWT ID) to all issued tokens for per-token revocation.

#### 3. GitHub OAuth CSRF Protection

The current OAuth flow uses a random `state` parameter but doesn't validate it on callback.
Add server-side state validation:

```typescript
// Store state in Redis with TTL=5min
await redis.setex(`oauth_state:${state}`, 300, userId || "pending");

// In callback, validate:
const storedState = await redis.get(`oauth_state:${req.query.state}`);
if (!storedState) return res.redirect("/login?error=invalid_state");
await redis.del(`oauth_state:${req.query.state}`);
```

#### 4. Repository Access Scope Validation

Before running analysis, verify the authenticated user still has access to the GitHub repo:

```typescript
// In debug route, before analysis:
const octokit = new Octokit({ auth: user.accessToken });
try {
  await octokit.repos.get({ owner: repo.owner, repo: repo.name });
} catch {
  return res.status(403).json({ error: "No longer have access to repository" });
}
```

#### 5. Input Sanitization

- Error messages are stored in DB and passed to LLM — sanitize to prevent prompt injection
- Add max length validation: `errorMessage: z.string().max(10000)`
- Strip null bytes and unusual Unicode from error messages

#### 6. Rate Limiting Per User

Add user-specific rate limits in addition to IP rate limits:

```typescript
// Per-user: 10 debug sessions per hour
const key = `rate_debug:${req.userId}`;
const count = await redis.incr(key);
await redis.expire(key, 3600);
if (count > 10) return res.status(429).json({ error: "Rate limit exceeded" });
```

#### 7. Repo Size Limits

Prevent abuse by limiting cloned repo size:

```typescript
// In indexing worker, after clone:
const { stdout } = await exec(`du -sb ${cloneDir}`);
const sizeBytes = parseInt(stdout.split("\t")[0]);
if (sizeBytes > 500 * 1024 * 1024) { // 500MB limit
  throw new Error("Repository too large to index (max 500MB)");
}
```

#### 8. Patch Safety Validation

Before applying patches, validate they don't modify sensitive files:

```typescript
const PROTECTED_PATTERNS = [".env", "secrets", "credentials", ".github/workflows"];
for (const pattern of PROTECTED_PATTERNS) {
  if (patch.includes(pattern)) {
    throw new Error(`Patch attempts to modify protected file: ${pattern}`);
  }
}
```

#### 9. Network Security
- Run all services in a private VPC subnet; only ALB is public
- Use security groups to restrict inter-service communication
- Enable TLS/HTTPS everywhere (use ACM certificates + ALB)
- Enable AWS WAF on CloudFront for additional protection

#### 10. Secrets Management
- Never commit `.env` files
- Use AWS Secrets Manager or HashiCorp Vault in production
- Rotate `JWT_SECRET` and `OPENAI_API_KEY` regularly
- Use IAM roles for AWS service access (not access keys)

---

## 7. Scalability Improvements <a name="scalability"></a>

### Horizontal Scaling

```yaml
# docker-compose.yml override for scaling
services:
  backend:
    deploy:
      replicas: 3
  ai-service:
    deploy:
      replicas: 2   # Limited by OpenAI API rate limits
```

With multiple backend replicas, ensure:
- Redis is used for all shared state (job queues, rate limits)
- PostgreSQL connection pooling via PgBouncer
- Repo storage on EFS (not local disk)

### BullMQ Scaling

```typescript
// Scale workers independently
const workers = Array.from({ length: 5 }, () => createIndexingWorker());
// Each worker handles 3 concurrent jobs = 15 total concurrent indexing jobs
```

### Caching Layer

Add Redis caching for frequently-accessed data:

```typescript
// Cache indexed repo file list (invalidated on re-index)
const cacheKey = `repo_files:${repoId}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);
// ... fetch and cache for 1 hour
await redis.setex(cacheKey, 3600, JSON.stringify(files));
```

### Embedding Caching

Cache embeddings for identical error messages:

```python
import hashlib

async def embed_with_cache(self, text: str) -> list[float]:
    cache_key = f"emb:{hashlib.sha256(text.encode()).hexdigest()}"
    cached = await redis.get(cache_key)
    if cached:
        return json.loads(cached)
    embedding = await self.embeddings.aembed_query(text)
    await redis.setex(cache_key, 86400, json.dumps(embedding))  # 24h cache
    return embedding
```

### Async PR Creation

Move PR creation to a BullMQ job instead of synchronous HTTP:

```typescript
// In pullrequests.ts
await prQueue.add("create-pr", { sessionId, userId }, { attempts: 3 });
res.json({ message: "PR creation queued", sessionId });

// In prWorker.ts
const worker = new Worker("pr-creation", async (job) => {
  await createPullRequest(job.data);
});
```

### Streaming AI Analysis

Use Server-Sent Events for real-time analysis updates:

```typescript
// Backend: stream analysis progress
app.get("/api/debug/:id/stream", authenticate, async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  
  const sendEvent = (event: string, data: object) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  
  sendEvent("status", { status: "embedding" });
  // ... stream progress through analysis pipeline
  sendEvent("complete", { rootCause, explanation, fix, patch });
  res.end();
});
```

### Database Optimizations

```sql
-- Add indexes for common query patterns
CREATE INDEX idx_debug_sessions_user_created 
  ON debug_sessions(user_id, created_at DESC);

CREATE INDEX idx_debug_sessions_status 
  ON debug_sessions(status) WHERE status IN ('PENDING', 'ANALYZING');

CREATE INDEX idx_repositories_user_indexed 
  ON repositories(user_id, indexed);
```

---

## 8. API Reference <a name="api-reference"></a>

### Authentication

All protected endpoints require: `Authorization: Bearer <jwt_token>`

### Endpoints

```
GET  /api/auth/github              → Redirect to GitHub OAuth
GET  /api/auth/github/callback     → OAuth callback (redirect)
GET  /api/auth/me                  → Get current user
POST /api/auth/logout              → Logout

GET  /api/repos/github             → List user's GitHub repos
GET  /api/repos                    → List indexed repos
POST /api/repos                    → Connect + index a repo
GET  /api/repos/:id/status         → Indexing status
POST /api/repos/:id/reindex        → Re-index a repo

POST /api/debug                    → Submit bug (returns sessionId)
GET  /api/debug                    → List all sessions
GET  /api/debug/:id                → Get session (poll for results)
DELETE /api/debug/:id              → Delete session

POST /api/pr/create                → Create PR from session
```

### AI Service Endpoints (internal)

```
POST /index     → Receive and index repository files
POST /analyze   → Run RAG analysis, return structured fix
GET  /health    → Health check
GET  /docs      → Swagger UI
```

---

## 9. Troubleshooting <a name="troubleshooting"></a>

### "Repository not indexed" error

1. Check indexing job status: `GET /api/repos/:id/status`
2. View AI service logs: `docker-compose logs ai-service`
3. Verify `OPENAI_API_KEY` is valid
4. Check ChromaDB is running: `curl http://localhost:8001/api/v1/heartbeat`

### Patch fails to apply

The patch uses the state of files at indexing time. If files have changed since indexing:
1. Re-index the repository (`POST /api/repos/:id/reindex`)
2. Re-submit the bug report

### OAuth redirect loop

Ensure `GITHUB_CALLBACK_URL` exactly matches what's registered in your GitHub OAuth App settings.

### ChromaDB collection not found

If you restart ChromaDB without persistent volumes, collections are lost.
Re-index all repositories after a ChromaDB restart.

### AI service timeout

For large repositories (>5000 files), embedding generation can take >5 minutes.
Increase Node backend timeout:
```typescript
// In debug route
const response = await axios.post(..., { timeout: 300_000 }); // 5 min
```

### Out of memory during indexing

Reduce batch size in `embedding_service.py`:
```python
batch_size = 20  # Reduce from 50
```

Or limit files per repo:
```typescript
const files = await collectCodeFiles(cloneDir);
const limited = files.slice(0, 2000); // Max 2000 files
```
