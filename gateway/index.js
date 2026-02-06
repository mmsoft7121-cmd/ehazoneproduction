import axios from 'axios';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';
const SITE_ID = process.env.SITE_ID || 'abuja';
const IFACE = process.env.WG_IFACE || `ehazone-${SITE_ID}`;
const DATA_DIR = path.join(os.homedir(), '.ehazone', `gateway-${SITE_ID}`);
const KEY_FILE = path.join(DATA_DIR, 'privatekey');
const PUB_FILE = path.join(DATA_DIR, 'publickey');

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function generateKeys() {
  ensureDir(DATA_DIR);
  if (fs.existsSync(KEY_FILE) && fs.existsSync(PUB_FILE)) {
    return {
      privateKey: fs.readFileSync(KEY_FILE, 'utf8').trim(),
      publicKey: fs.readFileSync(PUB_FILE, 'utf8').trim()
    };
  }
  try {
    const priv = execSync('wg genkey').toString().trim();
    const pub = execSync(`echo "${priv}" | wg pubkey`).toString().trim();
    fs.writeFileSync(KEY_FILE, priv, { mode: 0o600 });
    fs.writeFileSync(PUB_FILE, pub);
    return { privateKey: priv, publicKey: pub };
  } catch (e) {
    throw new Error('wg_not_available');
  }
}

async function registerGateway(publicKey) {
  const listenPort = Number(process.env.WG_PORT || 51820);
  const endpoint = process.env.PUBLIC_ENDPOINT || 'vpn.example.local:51820';
  const name = process.env.GW_NAME || `${SITE_ID}-gateway`;
  const res = await axios.post(`${SERVER_URL}/gateways/register`, {
    siteId: SITE_ID,
    name,
    publicKey,
    endpoint,
    listenPort
  });
  return res.data;
}

function writeBaseConfig(privateKey, listenPort) {
  const conf = `
[Interface]
Address = 0.0.0.0/0
ListenPort = ${listenPort}
PrivateKey = ${privateKey}
`;
  const confPath = `/etc/wireguard/${IFACE}.conf`;
  fs.writeFileSync(confPath, conf);
  return confPath;
}

function applyPeer(peer) {
  try {
    execSync(`wg set ${IFACE} peer ${peer.publicKey} persistent-keepalive ${peer.persistentKeepalive || 25} allowed-ips ${peer.allowedIps.join(',')}`);
  } catch (e) {
    // best-effort
  }
}

async function syncConfig(gatewayId) {
  const { data } = await axios.get(`${SERVER_URL}/gateway/config`, { params: { gatewayId } });
  for (const p of data.peers) {
    applyPeer(p);
  }
}

async function heartbeat(gatewayId) {
  try {
    await axios.post(`${SERVER_URL}/heartbeat`, { gatewayId, status: 'ok' });
  } catch {}
}

async function main() {
  const { privateKey, publicKey } = generateKeys();
  const gw = await registerGateway(publicKey);
  writeBaseConfig(privateKey, gw.listenPort);
  try { execSync(`wg-quick up ${IFACE}`); } catch {}
  setInterval(() => syncConfig(gw.id).catch(() => {}), 30_000);
  setInterval(() => heartbeat(gw.id).catch(() => {}), 30_000);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

