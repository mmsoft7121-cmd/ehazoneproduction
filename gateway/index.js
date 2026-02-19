import axios from 'axios';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

// ============================================================================
// CONFIGURATION
// ============================================================================

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';
const SITE_ID = process.env.SITE_ID || 'abuja';
const WG_IFACE = process.env.WG_IFACE || `ehazone-${SITE_ID}`;
const WG_PORT = parseInt(process.env.WG_PORT || '51820', 10);
const PUBLIC_ENDPOINT = process.env.PUBLIC_ENDPOINT || 'vpn.example.com:51820';
const GATEWAY_NAME = process.env.GW_NAME || `${SITE_ID}-gateway`;
const GATEWAY_API_TOKEN = process.env.GATEWAY_API_TOKEN || 'dev-gateway-token';
const DATA_DIR = path.join(os.homedir(), '.ehazone', `gateway-${SITE_ID}`);
const PRIV_FILE = path.join(DATA_DIR, 'privatekey');
const PUB_FILE = path.join(DATA_DIR, 'publickey');
const GATEWAY_FILE = path.join(DATA_DIR, 'gateway.json');
const CONFIG_UPDATE_INTERVAL = 30000; // 30 seconds
const HEARTBEAT_INTERVAL = 30000; // 30 seconds
const STREAM_RECONNECT_DELAY = 5000;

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

  info('Generating new WireGuard keys for gateway');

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
    error('Failed to generate WireGuard keys', err);
    throw new Error('WireGuard tools not available. Install wireguard-tools.');
  }
}

// ============================================================================
// GATEWAY REGISTRATION
// ============================================================================

async function registerGateway(publicKey) {
  info('Registering gateway', {
    name: GATEWAY_NAME,
    siteId: SITE_ID,
    endpoint: PUBLIC_ENDPOINT,
  });

  try {
    const response = await axios.post(
      `${SERVER_URL}/api/gateways/register`,
      {
        siteId: SITE_ID,
        name: GATEWAY_NAME,
        publicKey,
        endpoint: PUBLIC_ENDPOINT,
        listenPort: WG_PORT,
      },
      {
        headers: { 'x-gateway-token': GATEWAY_API_TOKEN },
      },
    );

    const gateway = response.data.data;
    const gatewayAccessToken = gateway.gatewayAccessToken;
    if (!gatewayAccessToken) {
      throw new Error('Gateway registration response missing gatewayAccessToken');
    }

    // Save gateway info
    fs.writeFileSync(
      GATEWAY_FILE,
      JSON.stringify({
        ...gateway,
        gatewayAccessToken,
        registeredAt: new Date().toISOString(),
      }, null, 2),
      { mode: 0o600 },
    );

    info('Gateway registered successfully', { gatewayId: gateway.id });

    return gateway;
  } catch (err) {
    error('Gateway registration failed', err, {
      status: err.response?.status,
      data: err.response?.data,
    });
    throw err;
  }
}

function getStoredGateway() {
  if (fs.existsSync(GATEWAY_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(GATEWAY_FILE, 'utf8'));
    } catch (err) {
      debug('Failed to load stored gateway', { error: err.message });
      return null;
    }
  }
  return null;
}

// ============================================================================
// WIREGUARD MANAGEMENT
// ============================================================================

function initializeWireGuardInterface(privateKey) {
  const confPath = `/etc/wireguard/${WG_IFACE}.conf`;
  const baseConfig = `# EHAzone WireGuard Gateway Configuration
# Generated at ${new Date().toISOString()}
# Site: ${SITE_ID}
# Gateway: ${GATEWAY_NAME}

[Interface]
PrivateKey = ${privateKey}
ListenPort = ${WG_PORT}
SaveConfig = false
`;

  try {
    fs.writeFileSync(confPath, baseConfig, { mode: 0o600 });
    info('WireGuard config file created', { path: confPath });

    // Try to bring up the interface
    try {
      runCommand('ip', ['link', 'show', WG_IFACE], { stdio: 'pipe' });
      info('WireGuard interface already exists', { interface: WG_IFACE });
    } catch {
      info('Bringing up WireGuard interface', { interface: WG_IFACE });
      runCommand('wg-quick', ['up', WG_IFACE], { stdio: 'inherit' });
    }
  } catch (err) {
    error('Failed to initialize WireGuard interface', err);
    throw err;
  }
}

async function syncPeersFromServer(gatewayId, gatewayAccessToken) {
  try {
    const response = await axios.get(`${SERVER_URL}/api/gateways/config/${gatewayId}`, {
      headers: { Authorization: `Bearer ${gatewayAccessToken}` },
    });
    const { peers } = response.data.data;

    debug('Syncing peers from server', { peerCount: peers.length });

    // Update each peer
    for (const peer of peers) {
      try {
        runCommand('wg', [
          'set',
          WG_IFACE,
          'peer',
          peer.publicKey,
          'allowed-ips',
          `${peer.vpnIp}/32`,
          'persistent-keepalive',
          '25',
        ]);
        debug('Peer added/updated', { publicKey: peer.publicKey.substring(0, 10) + '...' });
      } catch (err) {
        error('Failed to add peer', err, { peerId: peer.deviceId });
      }
    }

    info('Peer synchronization completed', { peerCount: peers.length });
  } catch (err) {
    error('Failed to sync peers from server', err, { gatewayId });
  }
}

async function sendHeartbeat(gatewayId, gatewayAccessToken) {
  try {
    const status = 'ONLINE'; // Could be extended to check actual status

    await axios.post(
      `${SERVER_URL}/api/gateways/${gatewayId}/heartbeat`,
      { status },
      { headers: { Authorization: `Bearer ${gatewayAccessToken}` } },
    );

    debug('Heartbeat sent', { gatewayId, status });
  } catch (err) {
    error('Failed to send heartbeat', err, { gatewayId });
  }
}

function startConfigUpdateStream(gatewayId, gatewayAccessToken) {
  let stopped = false;
  let activeStream = null;

  const connect = async () => {
    while (!stopped) {
      try {
        info('Connecting to gateway config stream', { gatewayId });
        const response = await axios.get(`${SERVER_URL}/api/gateways/stream/${gatewayId}`, {
          headers: { Authorization: `Bearer ${gatewayAccessToken}` },
          responseType: 'stream',
          timeout: 0,
        });

        activeStream = response.data;
        let buffer = '';

        activeStream.on('data', async (chunk) => {
          buffer += chunk.toString('utf8');
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';

          for (const block of blocks) {
            const lines = block.split('\n');
            const eventLine = lines.find((line) => line.startsWith('event: '));
            const dataLine = lines.find((line) => line.startsWith('data: '));
            if (!eventLine || !dataLine) {
              continue;
            }

            const event = eventLine.replace('event: ', '').trim();
            if (event === 'config_update') {
              info('Realtime config update received, syncing peers', { gatewayId });
              await syncPeersFromServer(gatewayId, gatewayAccessToken);
            }
          }
        });

        await new Promise((resolve) => {
          activeStream.on('end', resolve);
          activeStream.on('error', resolve);
          activeStream.on('close', resolve);
        });

        if (!stopped) {
          error('Config stream disconnected, reconnecting', new Error('stream closed'), { gatewayId });
        }
      } catch (err) {
        if (!stopped) {
          error('Failed to connect config stream', err, { gatewayId });
        }
      }

      if (!stopped) {
        await new Promise((resolve) => setTimeout(resolve, STREAM_RECONNECT_DELAY));
      }
    }
  };

  connect().catch((err) => error('Config stream loop crashed', err, { gatewayId }));

  return () => {
    stopped = true;
    if (activeStream) {
      activeStream.destroy();
    }
  };
}

// ============================================================================
// MAIN GATEWAY FLOW
// ============================================================================

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.GATEWAY_API_TOKEN) {
    throw new Error('GATEWAY_API_TOKEN is required in production');
  }

  info('EHAzone Gateway starting', {
    version: '1.0.0',
    serverUrl: SERVER_URL,
    siteId: SITE_ID,
    interface: WG_IFACE,
    listenPort: WG_PORT,
  });

  // Step 1: Generate or load WireGuard keys
  const { privateKey, publicKey } = getOrGenerateKeys();
  debug('WireGuard keys ready', { publicKey: publicKey.substring(0, 10) + '...' });

  // Step 2: Register gateway or load existing registration
  let gateway;
  try {
    gateway = await registerGateway(publicKey);
  } catch (err) {
    const storedGateway = getStoredGateway();
    if (storedGateway) {
      info('Using cached gateway registration', { gatewayId: storedGateway.id });
      gateway = storedGateway;
    } else {
      error('Cannot register gateway and no cached registration available', err);
      process.exit(1);
    }
  }

  // Step 3: Initialize WireGuard interface
  try {
    initializeWireGuardInterface(privateKey);
  } catch (err) {
    error('Failed to initialize WireGuard', err);
    process.exit(1);
  }

  // Step 4: Initial peer sync
  const gatewayAccessToken = gateway.gatewayAccessToken;
  if (!gatewayAccessToken) {
    throw new Error('No gatewayAccessToken available for gateway operations');
  }

  await syncPeersFromServer(gateway.id, gatewayAccessToken);

  // Step 5: Periodic peer sync
  const syncInterval = setInterval(async () => {
    await syncPeersFromServer(gateway.id, gatewayAccessToken);
  }, CONFIG_UPDATE_INTERVAL);

  info('Peer sync scheduled', { intervalMs: CONFIG_UPDATE_INTERVAL });

  // Step 5b: Realtime config stream
  const stopConfigStream = startConfigUpdateStream(gateway.id, gatewayAccessToken);
  info('Realtime config stream started');

  // Step 6: Periodic heartbeat
  const heartbeatInterval = setInterval(async () => {
    await sendHeartbeat(gateway.id, gatewayAccessToken);
  }, HEARTBEAT_INTERVAL);

  info('Heartbeat scheduled', { intervalMs: HEARTBEAT_INTERVAL });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    info('SIGTERM received, shutting down');
    clearInterval(syncInterval);
    clearInterval(heartbeatInterval);
    stopConfigStream();
    process.exit(0);
  });

  process.on('SIGINT', () => {
    info('SIGINT received, shutting down');
    clearInterval(syncInterval);
    clearInterval(heartbeatInterval);
    stopConfigStream();
    process.exit(0);
  });

  info('EHAzone Gateway ready');
}

// Run gateway
main().catch((err) => {
  error('Gateway crashed', err);
  process.exit(1);
});
