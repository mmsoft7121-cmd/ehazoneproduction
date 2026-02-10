#!/bin/sh
set -e

# Extract host and port from DATABASE_URL
# Format: postgresql://user:pass@host:port/db
DB_HOST=$(echo "$DATABASE_URL" | sed -E 's/.*@([^:]+).*/\1/')
DB_PORT=$(echo "$DATABASE_URL" | sed -E 's/.*:([0-9]+)\/.*/\1/')

# Default to 5432 if not found
DB_PORT=${DB_PORT:-5432}

echo "Waiting for PostgreSQL at $DB_HOST:$DB_PORT..."
RETRIES=60
until nc -z "$DB_HOST" "$DB_PORT" 2>/dev/null; do
  RETRIES=$((RETRIES-1))
  if [ "$RETRIES" -le 0 ]; then
    echo "Timed out waiting for Postgres at $DB_HOST:$DB_PORT"
    exit 1
  fi
  echo "Postgres not ready, retrying... ($RETRIES left)"
  sleep 1
done

echo "Postgres reachable, running migrations..."
# Generate Prisma client and run migrations in deploy mode if available
npx prisma generate || true
npx prisma migrate deploy || true

echo "Starting server"
exec npm start
