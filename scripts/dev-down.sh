#!/bin/sh
set -e

# Stops and removes the Docker Compose stack started by dev-up.sh
# Usage: ./scripts/dev-down.sh

ROOT_DIR=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT_DIR"

echo "Stopping and removing containers and volumes..."
docker compose down -v

echo "Done."
