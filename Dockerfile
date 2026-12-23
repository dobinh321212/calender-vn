# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
WORKDIR /workspace

ENV PNPM_HOME="/pnpm"
ENV pnpm_config_store_dir="/pnpm/store"
ENV PATH="$PNPM_HOME:$PATH"
ENV NEXT_TELEMETRY_DISABLED="1"

RUN apk add --no-cache libc6-compat openssl \
  && corepack enable \
  && corepack prepare pnpm@10.11.0 --activate

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/calendar-engine/package.json ./packages/calendar-engine/package.json

RUN if [ -f pnpm-lock.yaml ]; then \
      pnpm install --frozen-lockfile --reporter=append-only; \
    else \
      pnpm install --reporter=append-only; \
    fi

FROM deps AS dev
ENV NODE_ENV="development"
ENV HOSTNAME="0.0.0.0"
ENV PORT="3000"
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD="1"
ENV PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/usr/bin/chromium"

RUN apk add --no-cache \
  chromium \
  nss \
  freetype \
  harfbuzz \
  ca-certificates \
  ttf-freefont

COPY . .

EXPOSE 3000
CMD ["pnpm", "--filter", "@lich-viet/web", "dev"]

FROM deps AS builder
ENV NODE_ENV="production"

COPY . .

RUN pnpm --filter @lich-viet/calendar-engine typecheck \
  && pnpm --filter @lich-viet/web build

FROM node:22-alpine AS runner
WORKDIR /workspace

ENV NODE_ENV="production"
ENV NEXT_TELEMETRY_DISABLED="1"
ENV HOSTNAME="0.0.0.0"
ENV PORT="3000"

RUN apk add --no-cache libc6-compat openssl \
  && addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 --ingroup nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /workspace/apps/web/public ./apps/web/public
COPY --from=builder /workspace/apps/web/data/calendar ./apps/web/data/calendar
COPY --from=builder --chown=nextjs:nodejs /workspace/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /workspace/apps/web/.next/static ./apps/web/.next/static

USER nextjs

EXPOSE 3000
CMD ["node", "apps/web/server.js"]
