# EHAzone Client Agent Installation Guide

Complete instructions for installing and running the EHAzone client agent on user devices.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Linux Installation](#linux-installation)
3. [macOS Installation](#macos-installation)
4. [Windows Installation](#windows-installation)
5. [Configuration](#configuration)
6. [Verification](#verification)
7. [Troubleshooting](#troubleshooting)
8. [Uninstall](#uninstall)

---

## Prerequisites

### All Platforms

Required:
- Node.js 18.x or later
- npm 9.x or later
- WireGuard tools installed
- Internet connectivity
- Administrator/sudo access (to manage WireGuard)

### Check Prerequisites

```bash
# Check Node.js version
node --version
# Expected: v18.x.x or higher

# Check npm version
npm --version
# Expected: v9.x.x or higher

# Check WireGuard is installed
which wg
# Expected: /usr/bin/wg (Linux) or similar
```

---

## Linux Installation

### 1. Install Prerequisites

**Ubuntu/Debian:**
```bash
# Update package list
sudo apt-get update

# Install Node.js (if not already installed)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install WireGuard tools
sudo apt-get install -y wireguard wireguard-tools

# Enable WireGuard kernel module
sudo modprobe wireguard
echo "wireguard" | sudo tee /etc/modules-load.d/wireguard.conf
```

**CentOS/RHEL:**
```bash
# Install Node.js
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo dnf install -y nodejs

# Install WireGuard
sudo dnf install -y wireguard-tools

# Enable WireGuard kernel module
sudo modprobe wireguard
echo "wireguard" | sudo tee /etc/modules-load.d/wireguard.conf
```

### 2. Download Agent

**Option A: From Git Repository**
```bash
# Clone the repository
git clone https://github.com/your-org/ehazone.git
cd ehazone/agent
```

**Option B: Download Release Archive**
```bash
# Download and extract
wget https://releases.ehazone.example.com/ehazone-agent-v1.0.0.tar.gz
tar xzf ehazone-agent-v1.0.0.tar.gz
cd ehazone-agent
```

### 3. Setup Agent Directories

```bash
# Create local directory structure
mkdir -p ~/.ehazone/agent
cd ~/.ehazone/agent

# Copy agent script
cp /path/to/downloaded/agent/index.js .

# Create node_modules directory
npm init -y
npm install axios
```

### 4. Configure Agent

```bash
# Create configuration file
cat > ~/.ehazone/agent/.env <<EOF
# Control Plane
SERVER_URL=https://ehazone.example.com:4000

# Your Credentials
AGENT_EMAIL=your-email@company.com
AGENT_PASSWORD=your-password

# Site Configuration
SITE_ID=abuja

# Device Configuration
DEVICE_NAME=my-laptop-$(hostname)

# WireGuard Configuration
WG_IFACE=ehazone-abuja

# Debugging (optional)
DEBUG=false
EOF

# Restrict permissions
chmod 600 ~/.ehazone/agent/.env
chmod +x ~/.ehazone/agent/index.js
```

### 5. Install as Systemd User Service

```bash
# Create service directory
mkdir -p ~/.config/systemd/user

# Create service file
cat > ~/.config/systemd/user/ehazone-agent.service <<'EOF'
[Unit]
Description=EHAzone VPN Client Agent
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=%h/.ehazone/agent
ExecStart=/usr/bin/node index.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal
Environment="PATH=/usr/local/bin:/usr/bin"

[Install]
WantedBy=default.target
EOF

# Enable and start service
systemctl --user daemon-reload
systemctl --user enable ehazone-agent
systemctl --user start ehazone-agent

# Check status
systemctl --user status ehazone-agent
```

**Optional: Enable User Lingering** (keep service running after logout)
```bash
sudo loginctl enable-linger $USER
```

### 6. Verification

```bash
# View service status
systemctl --user status ehazone-agent

# View real-time logs
journalctl --user -u ehazone-agent -f

# Check WireGuard interface
sudo ip link show ehazone-abuja

# Test connectivity
ping -c 4 100.64.10.1  # Replace with actual VPN IP
```

---

## macOS Installation

### 1. Install Prerequisites

```bash
# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js
brew install node

# Install WireGuard
brew install wireguard-tools

# Verify installations
node --version
npm --version
wg --version
```

### 2. Download Agent

```bash
# Using git
git clone https://github.com/your-org/ehazone.git
cd ehazone/agent

# OR download manually
# Go to https://releases.ehazone.example.com/
# Download ehazone-agent-macos-v1.0.0.tar.gz
```

### 3. Setup Agent Directories

```bash
# Create agent directory
mkdir -p ~/.ehazone/agent
cd ~/.ehazone/agent

# Copy agent script
cp /path/to/downloaded/agent/index.js .

# Install dependencies
npm init -y
npm install axios
```

### 4. Configure Agent

```bash
# Create configuration
cat > ~/.ehazone/agent/.env <<EOF
SERVER_URL=https://ehazone.example.com:4000
AGENT_EMAIL=your-email@company.com
AGENT_PASSWORD=your-password
SITE_ID=abuja
DEVICE_NAME=macbook-pro
WG_IFACE=ehazone-abuja
DEBUG=false
EOF

# Restrict permissions
chmod 600 ~/.ehazone/agent/.env
chmod +x ~/.ehazone/agent/index.js
```

### 5. Install as LaunchAgent

**Option A: Using LaunchAgent (Recommended)**

```bash
# Create LaunchAgent directory
mkdir -p ~/Library/LaunchAgents

# Create plist file
cat > ~/Library/LaunchAgents/com.ehazone.agent.plist <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.ehazone.agent</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/node</string>
        <string>/Users/YOUR_USERNAME/.ehazone/agent/index.js</string>
    </array>
    <key>WorkingDirectory</key>
    <string>/Users/YOUR_USERNAME/.ehazone/agent</string>
    <key>StandardOutPath</key>
    <string>/Users/YOUR_USERNAME/.ehazone/agent/agent.log</string>
    <key>StandardErrorPath</key>
    <string>/Users/YOUR_USERNAME/.ehazone/agent/agent-error.log</string>
    <key>KeepAlive</key>
    <true/>
    <key>RunAtLoad</key>
    <true/>
</dict>
</plist>
EOF

# Replace YOUR_USERNAME with actual username
sed -i '' "s/YOUR_USERNAME/$USER/g" ~/Library/LaunchAgents/com.ehazone.agent.plist

# Load the agent
launchctl load ~/Library/LaunchAgents/com.ehazone.agent.plist
```

**Option B: Using Homebrew Services (Alternative)**

```bash
# Create a Homebrew service
# This is more complex; use LaunchAgent above instead
```

### 6. Verification

```bash
# Check if LaunchAgent is loaded
launchctl list | grep ehazone

# View logs
tail -f ~/.ehazone/agent/agent.log

# Check WireGuard interface
sudo ifconfig | grep -A5 ehazone

# Unload if needed
launchctl unload ~/Library/LaunchAgents/com.ehazone.agent.plist
```

---

## Windows Installation

### 1. Install Prerequisites

**Option A: Using Chocolatey (Recommended)**

```powershell
# Install Chocolatey (if not already installed)
# Run PowerShell as Administrator and execute:
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# Install Node.js
choco install nodejs

# Install WireGuard
choco install wireguard
```

**Option B: Manual Installation**

1. **Node.js**: Download from https://nodejs.org/ (LTS version)
2. **WireGuard**: Download from https://www.wireguard.com/install/#windows

### 2. Download Agent

```powershell
# Using Git (if installed)
git clone https://github.com/your-org/ehazone.git
cd ehazone\agent

# OR manually download from releases
# https://releases.ehazone.example.com/ehazone-agent-windows-v1.0.0.zip
# Extract to desired location
```

### 3. Setup Agent Directories

```powershell
# Create agent directory
New-Item -ItemType Directory -Path "$env:USERPROFILE\.ehazone\agent" -Force
cd "$env:USERPROFILE\.ehazone\agent"

# Copy agent script
Copy-Item "C:\path\to\agent\index.js" .

# Initialize npm and install dependencies
npm init -y
npm install axios
```

### 4. Configure Agent

```powershell
# Create .env configuration file
@"
SERVER_URL=https://ehazone.example.com:4000
AGENT_EMAIL=your-email@company.com
AGENT_PASSWORD=your-password
SITE_ID=abuja
DEVICE_NAME=$env:COMPUTERNAME
WG_IFACE=ehazone-abuja
DEBUG=false
"@ | Out-File -Encoding UTF8 "$env:USERPROFILE\.ehazone\agent\.env"
```

### 5. Install as Windows Service

**Option A: Using NSSM (Non-Sucking Service Manager)**

```powershell
# Download and install NSSM
choco install nssm

# Create the service
nssm install EHAzoneAgent "C:\Program Files\nodejs\node.exe" "$env:USERPROFILE\.ehazone\agent\index.js"

# Set working directory
nssm set EHAzoneAgent AppDirectory "$env:USERPROFILE\.ehazone\agent"

# Configure automatic restart
nssm set EHAzoneAgent AppExit Default Restart

# Start the service
nssm start EHAzoneAgent

# Check status
nssm status EHAzoneAgent
```

**Option B: Using Task Scheduler (Simpler Alternative)**

```powershell
# Create task
$action = New-ScheduledTaskAction -Execute "C:\Program Files\nodejs\node.exe" `
  -Argument "$env:USERPROFILE\.ehazone\agent\index.js" `
  -WorkingDirectory "$env:USERPROFILE\.ehazone\agent"

$trigger = New-ScheduledTaskTrigger -AtStartup

$principal = New-ScheduledTaskPrincipal -UserID "$env:USERNAME" `
  -LogonType ServiceAccount -RunLevel Highest

$task = New-ScheduledTask -Action $action -Trigger $trigger -Principal $principal `
  -Description "EHAzone VPN Client Agent"

Register-ScheduledTask -TaskName "EHAzoneAgent" -InputObject $task

# Verify
Get-ScheduledTask -TaskName "EHAzoneAgent" | Start-ScheduledTask
```

### 6. Verification

```powershell
# Check service status (using NSSM)
nssm status EHAzoneAgent

# OR using Task Scheduler
Get-ScheduledTask -TaskName "EHAzoneAgent"

# View logs
Get-EventLog -LogName System | Where-Object {$_.Source -eq "EHAzoneAgent"}

# Test WireGuard connectivity
Test-NetConnection -ComputerName google.com  # Should route through VPN

# Disable/Stop service
nssm stop EHAzoneAgent
# OR
Stop-ScheduledTask -TaskName "EHAzoneAgent"
```

---

## Configuration

### Environment Variables Explained

```bash
# Control Plane Server
SERVER_URL=https://ehazone.example.com:4000
# The backend API URL. Must be HTTPS in production.

# Your Account Credentials
AGENT_EMAIL=user@company.com
# Your email registered in EHAzone

AGENT_PASSWORD=your-secure-password
# Your password (change after first login)

# Site Configuration
SITE_ID=abuja
# Which site/office to connect to (abuja, kano, borno, etc.)

# Device Configuration
DEVICE_NAME=my-laptop
# Friendly name for this device (for management)

# WireGuard Interface Name
WG_IFACE=ehazone-abuja
# Linux/macOS only: Interface name created by WireGuard

# Debugging
DEBUG=false
# Set to 'true' for verbose logging
```

### Change Password

To change your password:

1. Log in to EHAzone dashboard (if available)
2. Update password in your account
3. Update `AGENT_PASSWORD` in `.env` file
4. Restart agent:
   ```bash
   # Linux
   systemctl --user restart ehazone-agent
   
   # macOS
   launchctl unload ~/Library/LaunchAgents/com.ehazone.agent.plist
   launchctl load ~/Library/LaunchAgents/com.ehazone.agent.plist
   
   # Windows
   nssm restart EHAzoneAgent
   ```

---

## Verification

### Check Agent is Running

**Linux/macOS:**
```bash
# Check service status
systemctl --user status ehazone-agent  # Linux
launchctl list | grep ehazone          # macOS

# View logs
journalctl --user -u ehazone-agent -n 50 -f  # Linux
tail -f ~/.ehazone/agent/agent.log            # macOS
```

**Windows:**
```powershell
# Check service status
nssm status EHAzoneAgent
Get-ScheduledTask -TaskName "EHAzoneAgent"
```

### Check WireGuard Interface

**Linux:**
```bash
# List interfaces
ip link show

# Check for ehazone-* interface
sudo wg show

# View detailed info
sudo wg show ehazone-abuja
```

**macOS:**
```bash
# List interfaces
ifconfig | grep -A10 "ehazone"

# View WireGuard status
sudo wg show ehazone-abuja
```

**Windows:**
```powershell
# List interfaces
Get-NetIPConfiguration

# View WireGuard status
& "C:\Program Files\WireGuard\wg-quick.exe" show ehazone-abuja
```

### Test Connectivity

```bash
# Once connected, test functionality
# Get your assigned VPN IP from agent logs

# Ping gateway
ping 100.64.10.1

# Test DNS
nslookup internal.company.local

# Check routing
# Linux: ip route show
# macOS: netstat -rn | grep 100.64
# Windows: route print
```

---

## Troubleshooting

### Agent Won't Start

**Check Prerequisites:**
```bash
# Verify Node.js
node --version
npm --version

# Verify WireGuard
wg --version  # Should not error

# Check file permissions
ls -la ~/.ehazone/agent/
# index.js should be executable
```

**Check Configuration:**
```bash
# Verify .env file exists
cat ~/.ehazone/agent/.env

# Check for required variables
grep SERVER_URL ~/.ehazone/agent/.env
grep AGENT_EMAIL ~/.ehazone/agent/.env
```

**View Logs:**
```bash
# Linux
journalctl --user -u ehazone-agent -n 100

# macOS
tail -100 ~/.ehazone/agent/agent.log

# Windows
Get-EventLog -LogName System | Where-Object {$_.Source -eq "EHAzoneAgent"} | Select-Object -First 20
```

### Can't Connect to Backend

```bash
# Test network connectivity
ping ehazone.example.com

# Test specific port
curl -v https://ehazone.example.com:4000/health

# Check DNS resolution
nslookup ehazone.example.com
```

### WireGuard Interface Won't Come Up

**Linux/macOS:**
```bash
# Check sudo access
sudo -v

# Try manual interface setup
sudo ip link add dev ehazone-test type wireguard

# Check kernel support
modprobe wireguard

# View kernel logs
sudo dmesg | tail -20
```

**Windows:**
```powershell
# Run PowerShell as Administrator
# Re-run installation

# Check WireGuard is running
Get-Service | Where-Object {$_.Name -like "*wireguard*"}
```

### Low Connectivity / Slow Connection

```bash
# Check MTU size
# Linux: ip link show ehazone-abuja
# macOS: ifconfig ehazone-abuja
# Windows: netsh interface ipv4 show subinterfaces

# Reduce MTU if needed (default 1420 for WireGuard)
# Linux: sudo ip link set dev ehazone-abuja mtu 1280
# macOS: sudo ifconfig ehazone-abuja mtu 1280
```

### Device Not Registered

```bash
# Check device record in backend
# Contact admin with your email and DEVICE_NAME

# Try re-registering
systemctl --user restart ehazone-agent  # Linux
launchctl unload/load ...                # macOS
nssm restart EHAzoneAgent               # Windows
```

---

## Uninstall

### Linux

```bash
# Stop service
systemctl --user stop ehazone-agent
systemctl --user disable ehazone-agent

# Remove service file
rm ~/.config/systemd/user/ehazone-agent.service
systemctl --user daemon-reload

# Remove agent files
rm -rf ~/.ehazone/agent

# Remove WireGuard interface
sudo ip link del ehazone-abuja

# Optional: Uninstall WireGuard
sudo apt-get remove wireguard wireguard-tools
```

### macOS

```bash
# Stop service
launchctl unload ~/Library/LaunchAgents/com.ehazone.agent.plist

# Remove service file
rm ~/Library/LaunchAgents/com.ehazone.agent.plist

# Remove agent files
rm -rf ~/.ehazone/agent

# Remove WireGuard interface
sudo ifconfig ehazone-abuja destroy

# Optional: Uninstall node/wireguard
brew uninstall node wireguard-tools
```

### Windows

**Using NSSM:**
```powershell
# Stop service
nssm stop EHAzoneAgent

# Remove service
nssm remove EHAzoneAgent confirm

# Remove files
Remove-Item -Path "$env:USERPROFILE\.ehazone\agent" -Recurse -Force
```

**Using Task Scheduler:**
```powershell
# Disable and remove task
Disable-ScheduledTask -TaskName "EHAzoneAgent"
Unregister-ScheduledTask -TaskName "EHAzoneAgent" -Confirm:$false

# Remove files
Remove-Item -Path "$env:USERPROFILE\.ehazone\agent" -Recurse -Force
```

---

## Support & Escalation

If you encounter issues:

1. **Check logs first** - They contain detailed error messages
2. **Verify prerequisites** - Node.js, npm, WireGuard installed
3. **Test connectivity** - Can you reach the server?
4. **Contact IT/Admin** - Provide:
   - OS and version
   - Node.js version
   - Last 50 lines of logs
   - Your email address
   - DEVICE_NAME

---

## Quick Reference

| Platform | Start Command | Log Location | Config Location |
|----------|---------------|--------------|-----------------|
| Linux | `systemctl --user start ehazone-agent` | `journalctl --user -u ehazone-agent -f` | `~/.ehazone/agent/.env` |
| macOS | `launchctl load ~/Library/LaunchAgents/com.ehazone.agent.plist` | `tail -f ~/.ehazone/agent/agent.log` | `~/.ehazone/agent/.env` |
| Windows | `nssm start EHAzoneAgent` | Event Viewer | `%USERPROFILE%\.ehazone\agent\.env` |

---

**Last Updated:** February 9, 2026  
**Version:** 1.0  
**Status:** Production Ready
