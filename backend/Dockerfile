FROM node:22-slim

WORKDIR /app

# Workspace manifests first so dependency layers stay cached while source changes.
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json

# node:22-slim ships neither ca-certificates nor libssl. Prisma's query engine
# links against libssl, and `prisma generate` picks the engine build by probing
# /usr/lib/*-linux-gnu for libssl.so.*, so both must be present before generate.
# Seed apt's trust store from Node's bundled roots, then use Debian over HTTPS.
RUN mkdir -p /etc/ssl/certs \
  && node -e 'require("fs").writeFileSync("/etc/ssl/certs/ca-certificates.crt", require("tls").rootCertificates.join("\n"))' \
  && sed -i 's|http://deb.debian.org|https://deb.debian.org|g; s|http://security.debian.org|https://security.debian.org|g' /etc/apt/sources.list.d/debian.sources \
  && apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates libssl3 openssl \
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
