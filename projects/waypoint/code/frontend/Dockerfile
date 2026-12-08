# NOT verified by actually building/running it -- Docker isn't installed in
# the sandbox this was written in. `output: 'standalone'` in next.config.ts
# was confirmed (via a real `pnpm build`) to produce exactly the
# .next/standalone/{server.js,node_modules,package.json} layout this copies,
# but the container itself has not been built or run. Treat this as
# reviewed-not-run until you've actually done `docker compose up` once.

FROM node:20-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm build

FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=build /app/public ./public
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
