FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# See next.config.ts
RUN BUILD_STANDALONE=1 npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Only used by hosting, which runs them before the server: see infra/stack.yml
COPY --chown=node:node migrations ./migrations
COPY --chown=node:node scripts/migrate.ts scripts/migration-file.ts scripts/demo-data.ts scripts/insert-demo.ts scripts/seed-if-empty.ts ./scripts/
COPY --chown=node:node lib/dates.ts lib/password.ts ./lib/
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Secrets and settings are given at run time, never at build time.
CMD ["node", "server.js"]
