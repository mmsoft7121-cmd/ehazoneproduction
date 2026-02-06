#!/usr/bin/env bash
set -euo pipefail

BIN_NAME="client-agent"
SERVICE_NAME="client-agent"

echo "[*] Installing ${BIN_NAME} on Linux..."

if [[ ! -f "${BIN_NAME}" ]]; then
  echo "Error: ${BIN_NAME} binary not found in current directory."
  echo "Build it first with: GOOS=linux GOARCH=amd64 go build -o client-agent ./cmd"
  exit 1
fi

sudo install -m 0755 "${BIN_NAME}" /usr/local/bin/${BIN_NAME}

SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

sudo bash -c "cat > ${SERVICE_FILE}" <<EOF
[Unit]
Description=EHAZone Client Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=/usr/local/bin/${BIN_NAME} login
Restart=always
RestartSec=5
Environment=EHA_AGENT_SERVER_URL=https://vpn.internal.example

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now ${SERVICE_NAME}

echo "[*] Installation complete. Service status:"
systemctl status ${SERVICE_NAME} --no-pager || true

