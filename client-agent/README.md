# EHAZone Client Agent

This is a cross-platform client agent written in Go for an internal Firezone-style Zero Trust VPN deployment. It authenticates users, registers devices, fetches WireGuard configuration from the control plane, and manages a local WireGuard tunnel.

## Features

- JWT-based authentication to the control plane
- Device keypair generation using WireGuard tools
- Device registration with the server
- Fetch and decrypt WireGuard configuration
- Start/stop/restart WireGuard tunnel via `wg-quick`
- Periodic configuration refresh and atomic updates
- Structured logging to the server
- Minimal CLI:
  - `client-agent login`
  - `client-agent status`
  - `client-agent reconnect`

## Building

From the `client-agent` directory:

```bash
go mod tidy

# Linux
GOOS=linux GOARCH=amd64 go build -o client-agent ./cmd

# macOS
GOOS=darwin GOARCH=amd64 go build -o client-agent ./cmd

# Windows
GOOS=windows GOARCH=amd64 go build -o client-agent.exe ./cmd
```

## Configuration

The agent expects the following environment variables:

- `EHA_AGENT_SERVER_URL` – HTTPS URL of the control plane (e.g. `https://vpn.internal.example`)
- `EHA_AGENT_WG_IFACE` – WireGuard interface name (default: `ehazone0`)
- `EHA_AGENT_WG_CONFIG_PATH` – Optional override for config path

## Usage

```bash
client-agent login -email user@example.com
client-agent status
client-agent reconnect -email user@example.com
```

The `login` command performs:

1. JWT login using email and password
2. Local keypair generation (via `wg` tools)
3. Device registration with the server
4. Config fetch and tunnel bring-up
5. Start of a background updater loop

## Deployment

### Linux

```bash
./scripts/install_linux.sh
```

Creates a systemd service that runs `client-agent login` on boot.

### macOS

```bash
./scripts/install_macos.sh
```

Installs the binary and a LaunchAgent plist to run at user login.

### Windows

```powershell
.\scripts\install_windows.ps1
```

Installs `client-agent.exe` and registers a Windows service that runs at startup.

## Security Notes

- JWTs are stored in the OS keyring (DPAPI / Keychain / Secret Service).
- WireGuard private keys are stored locally with restrictive file permissions.
- Config decryption uses AES-GCM; key management is deployment-specific and must be integrated in `internal/config`.
- All control-plane traffic must use TLS with certificate validation.

