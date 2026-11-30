FROM node:22-slim

WORKDIR /app

# Workspace manifests first so dependency layers stay cached while source changes.
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json

# node:22-slim ships no libssl. Prisma's query engine links against it and
# `prisma generate` picks the engine build by probing for libssl.so.3.
RUN apt-get update \
  && apt-get install -y --no-install-recommends libssl3 openssl \
  && rm -rf /var/lib/apt/lists/*

RUN npm ci --workspace backend

# Application source plus the Prisma schema, migrations and demo seed.
COPY prisma ./prisma
COPY backend ./backend

# The Prisma client must exist before tsc compiles backend/src.
RUN npx prisma generate --schema prisma/schema.prisma \
  && npm run build --workspace backend \
  && chmod +x /app/backend/docker-entrypoint.sh

ENV NODE_ENV=production
ENV PATH="/app/node_modules/.bin:${PATH}"
EXPOSE 4000

ENTRYPOINT ["/app/backend/docker-entrypoint.sh"]
