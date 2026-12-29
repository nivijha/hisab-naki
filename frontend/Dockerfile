FROM node:22-slim

WORKDIR /app

# Workspace manifests first so dependency layers stay cached while source changes.
COPY package.json package-lock.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN npm ci --workspace frontend

COPY frontend ./frontend
WORKDIR /app/frontend

# Inlined at build time by Next; the browser calls the backend directly.
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_TELEMETRY_DISABLED=1

RUN npx next build

ENV PATH="/app/node_modules/.bin:/app/frontend/node_modules/.bin:${PATH}"
EXPOSE 3000
CMD ["next", "start", "-p", "3000", "-H", "0.0.0.0"]
