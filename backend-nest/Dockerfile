# syntax=docker/dockerfile:1

FROM node:22-slim AS base
WORKDIR /app

# Install build tools only when compiling native modules like bcrypt
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
  && rm -rf /var/lib/apt/lists/*

# 1. Install all dependencies and build TypeScript
FROM base AS build
COPY package.json package-lock.json* ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# 2. Install production-only dependencies for runtime
FROM node:22-slim AS prod-deps
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && apt-get purge -y python3 make g++ && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*

# 3. Minimal runtime image
FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/dist ./dist

# Ensure uploads directory exists where main.ts serves /uploads/
RUN mkdir -p /app/uploads

EXPOSE 3001

CMD ["node", "dist/main.js"]