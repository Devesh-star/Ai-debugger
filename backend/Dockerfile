# Stage 1: Install production dependencies
FROM node:20-alpine AS builder
WORKDIR /app

RUN apk add --no-cache git ca-certificates

COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

# Stage 2: Production runner
FROM node:20-alpine AS runner
WORKDIR /app

RUN apk add --no-cache git ca-certificates

COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY . .

RUN mkdir -p /tmp/repos

EXPOSE 4000
CMD ["npx", "tsx", "src/index.ts"]
