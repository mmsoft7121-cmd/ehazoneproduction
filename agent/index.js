import axios from 'axios';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import crypto from 'crypto';

// ============================================================================
// CONFIGURATION
// ============================================================================

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';
const AGENT_EMAIL = process.env.AGENT_EMAIL || 'admin@eha.local';
const AGENT_PASSWORD = process.env.AGENT_PASSWORD || 'changeme';
const SITE_ID = process.env.SITE_ID || 'abuja'; // required
const DEVICE_NAME = process.env.DEVICE_NAME || `ehazone-${SITE_ID}`;
const WG_IFACE = process.env.WG_IFACE || `ehazone-${SITE_ID}`;
const DATA_DIR = path.join(os.homedir(), '.ehazone', 'agent');
const PRIV_FILE = path.join(DATA_DIR, 'privatekey');
const PUB_FILE = path.join(DATA_DIR, 'publickey');
const DEVICE_FILE = path.join(DATA_DIR, 'device.json');
const TOKEN_FILE = path.join(DATA_DIR, 'token.json');
const CONFIG_UPDATE_INTERVAL = 60000; // 60 seconds
const HEARTBEAT_INTERVAL = 30000; // 30 seconds

// ============================================================================
// LOGGING
// ============================================================================

function log(level, message, data = {}) {
  const timestamp = new Date().toISOString();
  console.log(JSON.stringify({
    timestamp,
    level,
    message,
    ...data,
  }));
}

function info(message, data = {}) {
  log('INFO', message, data);
}

function error(message, err, data = {}) {
  log('ERROR', message, {
    error: err?.message || String(err),
    stack: err?.stack,
    ...data,
  });
}

function debug(message, data = {}) {
  if (process.env.DEBUG) {
    log('DEBUG', message, data);
  }
}

function runCommand(command, args = [], options = {}) {
  return execFileSync(command, args, {
    encoding: 'utf8',
    ...options,
  });
}

// ============================================================================
// WIREGUARD KEY MANAGEMENT
// ============================================================================

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function getOrGenerateKeys() {
  ensureDir(DATA_DIR);

  if (fs.existsSync(PRIV_FILE) && fs.existsSync(PUB_FILE)) {
    debug('Loading existing WireGuard keys', { privFile: PRIV_FILE });
    return {
      privateKey: fs.readFileSync(PRIV_FILE, 'utf8').trim(),
      publicKey: fs.readFileSync(PUB_FILE, 'utf8').trim(),
    };
  }

  info('Generating new WireGuard keys');

  try {
    const privateKey = runCommand('wg', ['genkey']).trim();
    const publicKey = runCommand('wg', ['pubkey'], {
      input: `${privateKey}\n`,
    }).trim();

    fs.writeFileSync(PRIV_FILE, privateKey, { mode: 0o600 });
    fs.writeFileSync(PUB_FILE, publicKey, { mode: 0o644 });

    info('WireGuard keys generated successfully');

    return { privateKey, publicKey };
  } catch (err) {
    error('Failed to generate WireGuard keys', err, {
      wgNotAvailable: true,
    });
    throw new Error('WireGuard tools not available. Install wireguard-tools.');
  }
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

async function authenticate() {
  info('Authenticating to control plane', { email: AGENT_EMAIL });

  try {
    const response = await axios.post(`${SERVER_URL}/api/auth/login`, {
      email: AGENT_EMAIL,
      password: AGENT_PASSWORD,
    });

    const { accessToken, refreshToken } = response.data.data;

    // Save tokens
    fs.writeFileSync(
      TOKEN_FILE,
      JSON.stringify({
        accessToken,
        refreshToken,
        savedAt: new Date().toISOString(),
      }),
      { mode: 0o600 },
    );

    info('Authentication successful');

    return { accessToken, refreshToken };
  } catch (err) {
    error('Authentication failed', err, {
      email: AGENT_EMAIL,
      status: err.response?.status,
    });
    throw err;
  }
}

function getStoredToken() {
  if (fs.existsSync(TOKEN_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
      return data.accessToken;
    } catch (err) {
      debug('Failed to load stored token', { error: err.message });
      return null;
    }
  }
  return null;
}

// ============================================================================
// DEVICE MANAGEMENT
// ============================================================================

async function registerDevice(accessToken, publicKey) {
  info('Registering device', { name: DEVICE_NAME, siteId: SITE_ID });

  try {
    const response = await axios.post(
      `${SERVER_URL}/api/devices/register`,
      {
        publicKey,
        siteId: SITE_ID,
        name: DEVICE_NAME,
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    const device = response.data.data;

    // Save device info
    fs.writeFileSync(
      DEVICE_FILE,
      JSON.stringify({
        ...device,
        registeredAt: new Date().toISOString(),
      }, null, 2),
      { mode: 0o600 },
    );

    info('Device registered successfully', {
      deviceId: device.id,
      vpnIp: device.vpnIp,
    });

    return device;
  } catch (err) {
    error('Device registration failed', err, {
      status: err.response?.status,
      data: err.response?.data,
    });
    throw err;
  }
}

function getStoredDevice() {
  if (fs.existsSync(DEVICE_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(DEVICE_FILE, 'utf8'));
    } catch (err) {
      debug('Failed to load stored device', { error: err.message });
      return null;
    }
  }
  return null;
}

// ============================================================================
// WIREGUARD CONFIGURATION
// ============================================================================

async function fetchDeviceConfig(accessToken, deviceId) {
  try {
    const response = await axios.get(`${SERVER_URL}/api/devices/config/${deviceId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    return response.data.data;
  } catch (err) {
    error('Failed to fetch device config', err, {
      deviceId,
      status: err.response?.status,
    });
    throw err;
  }
}

function buildWireGuardConfig(config, privateKey) {
  const {
    device: { vpnIp },
    gateway: { endpoint, listenPort, publicKey: gatewayPublicKey },
    allowedIps,
    dnsServers,
  } = config;

  const dns = dnsServers && dnsServers.length > 0
    ? dnsServers.join(', ')
    : '8.8.8.8, 8.8.4.4';

  return `# EHAzone WireGuard Configuration
# Generated at ${new Date().toISOString()}
# Site: ${SITE_ID}
# Device: ${vpnIp}

[Interface]
PrivateKey = ${privateKey}
Address = ${vpnIp}/32
DNS = ${dns}

[Peer]
PublicKey = ${gatewayPublicKey}
AllowedIPs = ${allowedIps.join(', ')}
Endpoint = ${endpoint}:${listenPort}
PersistentKeepalive = 25
`;
}

async function applyWireGuardConfig(configText) {
  const tempConfPath = `/tmp/ehazone-${WG_IFACE}.conf`;
  const confPath = `/etc/wireguard/${WG_IFACE}.conf`;

  try {
    // Write to temp file
    fs.writeFileSync(tempConfPath, configText, { mode: 0o600 });

    // Check if interface already exists
    try {
      runCommand('ip', ['link', 'show', WG_IFACE], { stdio: 'pipe' });
      // Interface exists, update it
      info('Updating WireGuard interface', { interface: WG_IFACE });
      runCommand('wg-quick', ['down', WG_IFACE], { stdio: 'pipe' });
      runCommand('wg-quick', ['up', WG_IFACE], { stdio: 'inherit' });
    } catch {
      // Interface doesn't exist, create it
      info('Creating WireGuard interface', { interface: WG_IFACE });
      runCommand('wg-quick', ['up', WG_IFACE], { stdio: 'inherit' });
    }

    // Write to permanent location
    fs.copyFileSync(tempConfPath, confPath);

    info('WireGuard configuration applied', { interface: WG_IFACE });
  } catch (err) {
    error('Failed to apply WireGuard config', err, {
      interface: WG_IFACE,
    });
    // Non-fatal error - continue running
  }
}

// ============================================================================
// MAIN AGENT FLOW
// ============================================================================

async function main() {
  info('EHAzone Agent starting', {
    version: '1.0.0',
    serverUrl: SERVER_URL,
    siteId: SITE_ID,
    device: DEVICE_NAME,
  });

  // Step 1: Generate or load WireGuard keys
  const { privateKey, publicKey } = getOrGenerateKeys();
  debug('WireGuard keys ready', { publicKey: publicKey.substring(0, 10) + '...' });

  // Step 2: Authenticate
  let accessToken;
  try {
    const tokens = await authenticate();
    accessToken = tokens.accessToken;
  } catch (err) {
    // Try to use stored token
    const storedToken = getStoredToken();
    if (storedToken) {
      info('Using cached token for authentication');
      accessToken = storedToken;
    } else {
      error('Cannot authenticate and no cached token available', err);
      process.exit(1);
    }
  }

  // Step 3: Register device or load existing registration
  let device;
  try {
    device = await registerDevice(accessToken, publicKey);
  } catch (err) {
    const storedDevice = getStoredDevice();
    if (storedDevice) {
      info('Using cached device registration', { deviceId: storedDevice.id });
      device = storedDevice;
    } else {
      error('Cannot register device and no cached registration available', err);
      process.exit(1);
    }
  }

  // Step 4: Initial configuration fetch and apply
  let lastConfigHash = '';
  async function updateConfig() {
    try {
      const config = await fetchDeviceConfig(accessToken, device.id);
      const confText = buildWireGuardConfig(config, privateKey);

      // Simple hash to detect changes
      const hash = crypto
        .createHash('sha256')
        .update(confText)
        .digest('hex');

      if (hash !== lastConfigHash) {
        info('Configuration changed, applying update');
        await applyWireGuardConfig(confText);
        lastConfigHash = hash;
      } else {
        debug('Configuration unchanged');
      }
    } catch (err) {
      error('Failed to update config', err);
    }
  }

  // Apply initial config
  await updateConfig();

  // Step 5: Periodic config refresh
  setInterval(updateConfig, CONFIG_UPDATE_INTERVAL);
  info('Config refresh scheduled', { intervalMs: CONFIG_UPDATE_INTERVAL });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    info('SIGTERM received, shutting down');
    process.exit(0);
  });

  process.on('SIGINT', () => {
    info('SIGINT received, shutting down');
    process.exit(0);
  });

  info('EHAzone Agent ready');
}

// Run agent
main().catch((err) => {
  error('Agent crashed', err);
  process.exit(1);
});
