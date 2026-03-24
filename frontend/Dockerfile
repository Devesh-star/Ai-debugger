FROM node:20-bookworm-slim
WORKDIR /app

COPY package*.json ./

# Retry install up to 3 times for flaky networks
RUN npm install || npm install || npm install

COPY . .

EXPOSE 3000

# Run Next.js in dev mode — no build step needed
ENV NODE_ENV=development
CMD ["npx", "next", "dev", "-p", "3000"]
