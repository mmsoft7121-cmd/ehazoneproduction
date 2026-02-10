#!/bin/sh
set -e

# Starts the Docker Compose stack (builds images if necessary) and tails the server logs.
# Usage: ./scripts/dev-up.sh

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT_DIR"

echo "Building and starting containers (detached)..."
docker compose up --build -d

echo "Waiting a few seconds for services to initialize..."
sleep 3

echo "Tailing server logs (ctrl-c to detach)..."
docker compose logs -f server
