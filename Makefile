##############################################
# Makefile - convenient local targets for EHAzone
##############################################

COMPOSE=docker compose

.PHONY: help dev-up dev-down compose-up compose-down logs build-server prisma-generate prisma-migrate prisma-seed test
.PHONY: build-prod

help:
	@echo "Available targets:"
	@echo "  make dev-up          # start compose (build if needed) and tail server logs"
	@echo "  make dev-down        # stop compose and remove volumes"
	@echo "  make compose-up      # start compose detached"
	@echo "  make compose-down    # stop compose and remove volumes"
	@echo "  make logs            # tail server logs"
	@echo "  make build-server    # build only the server image"
	@echo "  make prisma-generate # run prisma generate in server container"
	@echo "  make prisma-migrate  # run prisma migrate deploy in server container"
	@echo "  make prisma-seed     # run db seed"
	@echo "  make test            # run server tests"

dev-up:
	@chmod +x ./scripts/dev-up.sh || true
	./scripts/dev-up.sh

dev-down:
	@chmod +x ./scripts/dev-down.sh || true
	./scripts/dev-down.sh

compose-up:
	$(COMPOSE) up --build -d

compose-down:
	$(COMPOSE) down -v

logs:
	$(COMPOSE) logs -f server

build-server:
	$(COMPOSE) build server

# Build a production-optimized server image using the production Dockerfile
build-prod:
	docker build -f server/Dockerfile.prod -t ehazone/server:prod ./server

prisma-generate:
	$(COMPOSE) run --rm server npx prisma generate

prisma-migrate:
	$(COMPOSE) run --rm server npx prisma migrate deploy

prisma-seed:
	$(COMPOSE) run --rm server npm run db:seed

test:
	$(COMPOSE) run --rm server npm test
