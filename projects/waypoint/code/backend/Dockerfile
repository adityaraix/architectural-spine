# NOT verified by actually building/running it -- Docker isn't installed in
# the sandbox this was written in. The multi-stage layout, the `openssl`
# package (Prisma's query engine needs it on Alpine), and the prune-before-
# copy ordering are all standard, well-documented patterns, but treat this as
# reviewed-not-run until you've actually done `docker compose up` once.
# See ../docker-compose.yml and ../README.md "Self-hosting" for how it's meant to run.

FROM node:20-alpine AS base
RUN apk add --no-cache openssl
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm build
RUN pnpm prune --prod

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY package.json docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

EXPOSE 4000
ENTRYPOINT ["./docker-entrypoint.sh"]
