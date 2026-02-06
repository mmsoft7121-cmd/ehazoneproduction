#!/usr/bin/env bash
set -euo pipefail

BIN_NAME="client-agent"
PLIST_NAME="com.ehazone.client-agent"

echo "[*] Installing ${BIN_NAME} on macOS..."

if [[ ! -f "${BIN_NAME}" ]]; then
  echo "Error: ${BIN_NAME} binary not found in current directory."
  echo "Build it first with: GOOS=darwin GOARCH=amd64 go build -o client-agent ./cmd"
  exit 1
fi

install_path="/usr/local/bin/${BIN_NAME}"
sudo install -m 0755 "${BIN_NAME}" "${install_path}"

PLIST_PATH="${HOME}/Library/LaunchAgents/${PLIST_NAME}.plist"

cat > "${PLIST_PATH}" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PLIST_NAME}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${install_path}</string>
    <string>login</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>EnvironmentVariables</key>
  <dict>
    <key>EHA_AGENT_SERVER_URL</key>
    <string>https://vpn.internal.example</string>
  </dict>
</dict>
</plist>
EOF

launchctl unload "${PLIST_PATH}" 2>/dev/null || true
launchctl load "${PLIST_PATH}"

echo "[*] Installation complete. Agent will start automatically at login."

