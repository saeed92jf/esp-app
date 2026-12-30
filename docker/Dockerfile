# ==============================================================================
# ESP CORE Frontend (esp-app) — Multi-Stage Production Dockerfile
# ==============================================================================

FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY scripts/patch-mlightcad.mjs ./scripts/patch-mlightcad.mjs
RUN --mount=type=cache,target=/root/.npm \
    npm_config_maxsockets=2 npm ci --legacy-peer-deps --no-audit --no-fund --fetch-retries=15 --fetch-retry-mintimeout=5000 --fetch-retry-maxtimeout=60000

FROM node:22-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    DOCKER_BUILD=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_MODE=real
ARG NEXT_PUBLIC_API_BASE_URL=/api/real
ARG NEXT_PUBLIC_BACKEND_URL=http://backend:8000/api/v1
ARG BACKEND_API_URL=http://backend:8000/api/v1
ENV NEXT_PUBLIC_API_MODE=${NEXT_PUBLIC_API_MODE} \
    NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL} \
    NEXT_PUBLIC_BACKEND_URL=${NEXT_PUBLIC_BACKEND_URL} \
    BACKEND_API_URL=${BACKEND_API_URL}
RUN NODE_OPTIONS="--max-old-space-size=2560" npx tsc --noEmit \
    && NODE_OPTIONS="--max-old-space-size=3072" SKIP_TYPECHECK=1 npm run build

FROM node:22-slim AS runner
WORKDIR /app
ARG BACKEND_API_URL=http://backend:8000/api/v1
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME="0.0.0.0" \
    BACKEND_API_URL=${BACKEND_API_URL} \
    NEXT_PUBLIC_BACKEND_URL=${BACKEND_API_URL}

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 --ingroup nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
