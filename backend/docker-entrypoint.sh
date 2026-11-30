#!/bin/sh
set -eu

RUNTIME_DIR=/app/.runtime
SECRETS_FILE="$RUNTIME_DIR/secrets.env"
mkdir -p "$RUNTIME_DIR"

# Generate long-lived signing secrets on first boot and keep them in a named
# volume so sessions survive container restarts. Nothing is hardcoded in the
# image and no secret is ever printed.
if [ ! -s "$SECRETS_FILE" ]; then
  JWT_SECRET_VALUE="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(48).toString("base64url"))')"
  OTP_HASH_SECRET_VALUE="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(48).toString("base64url"))')"
  umask 077
  cat > "$SECRETS_FILE" <<EOF
JWT_SECRET=$JWT_SECRET_VALUE
OTP_HASH_SECRET=$OTP_HASH_SECRET_VALUE
EOF
  chmod 600 "$SECRETS_FILE"
fi

# shellcheck disable=SC1090
. "$SECRETS_FILE"
export JWT_SECRET OTP_HASH_SECRET

# Apply migrations. Compose waits for the database healthcheck first; the retry
# loop only covers the short window where Postgres is up but not yet accepting.
attempt=0
until prisma migrate deploy --schema prisma/schema.prisma >/tmp/migrate.log 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 30 ]; then
    echo "Prisma migrate deploy failed after $attempt attempts:" >&2
    cat /tmp/migrate.log >&2
    exit 1
  fi
  echo "Waiting for database (attempt $attempt)..." >&2
  sleep 2
done
echo "Database migrations applied."

# Idempotent demo seed so the app is usable immediately after `docker compose up`.
if tsx prisma/seed.ts; then
  echo "Demo seed data ready."
else
  echo "WARNING: demo seed failed; the app will start without sample data." >&2
fi

exec node backend/dist/server.js
