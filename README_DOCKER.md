# Local Docker Compose for EHAzone (Postgres + Server + Agent + Gateway)

This file provides quick steps to run the full stack locally using Docker Compose for end-to-end testing.

Prerequisites
- Docker & Docker Compose installed on your machine
- Port 4000 and 5432 free locally

Steps

1. Create `.env` for the server

Copy the example and adjust secrets:

```bash
cp server/.env.example server/.env
# Edit server/.env and set DATABASE_URL as below (matches compose):
# DATABASE_URL="postgresql://ehazone:secret@postgres:5432/ehazone"
# In compose we expose Postgres on host as well; for containers use the service name 'postgres'
```

2. Create `.env` for agent and gateway (examples)

```bash
# agent/.env
cat > agent/.env <<EOF
SERVER_URL=http://localhost:4000
AGENT_EMAIL=admin@eha.local
AGENT_PASSWORD=changeme
SITE_ID=abuja
DEVICE_NAME=local-agent
WG_IFACE=ehazone-test
DEBUG=true
EOF

# gateway/.env
cat > gateway/.env <<EOF
SERVER_URL=http://localhost:4000
SITE_ID=abuja
GATEWAY_NAME=local-gw
PUBLIC_KEY=GW_PUB
ENDPOINT=127.0.0.1:51820
LISTEN_PORT=51820
DEBUG=true
EOF
```

3. Start the stack

```bash
# from repo root
docker compose up --build
```

Note: Docker Compose automatically loads `docker-compose.override.yml` if present. The repository includes an override that runs the server in development mode (`npm run dev`) and mounts the `server` source directory into the container so code changes are available inside the container.

Development hot-reload (optional)

The default `dev` script uses `ts-node` (no file-watch restart). For automatic restart on file changes, either install `nodemon` locally and run:

```bash
# from server folder
npm install --save-dev nodemon
# then run with nodemon (container override or locally):
npx nodemon --watch src --exec "node --loader ts-node/esm src/server.ts"
```

Or modify the `docker-compose.override.yml` service command to:

```yaml
command: ["npx","nodemon","--watch","src","--exec","node --loader ts-node/esm src/server.ts"]
```

4. Observe logs

- Server logs: `docker compose logs -f server`
- Agent logs: `docker compose logs -f agent`
- Gateway logs: `docker compose logs -f gateway`

5. Run smoke tests

Use the earlier curl commands (login, register device, fetch config) pointed at `http://localhost:4000`.

Notes & Troubleshooting
- The server container's `entrypoint.sh` waits for Postgres and attempts to run `prisma migrate deploy` on startup. If migrations fail in dev, check `prisma` logs and run migrations manually on host.
- If you prefer to run server in dev mode (ts-node), the included `docker-compose.override.yml` does this and mounts source for quick edits. For full auto-reload, use `nodemon` as shown above.

Cleanup

```bash
docker compose down -v
```
Helper scripts
--------------

Two small helper scripts are included in `scripts/` to simplify local development:

- `scripts/dev-up.sh` — builds the images, starts the stack detached, then tails the `server` logs.
- `scripts/dev-down.sh` — stops the stack and removes containers and volumes.

Make them executable and run:

```bash
chmod +x scripts/dev-up.sh scripts/dev-down.sh
./scripts/dev-up.sh   # builds, starts and tails server logs
# when finished, in another terminal or after ctrl-c:
./scripts/dev-down.sh # stops and cleans up
```

These scripts run `docker compose` from the repository root so run them from the project root.
