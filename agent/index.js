import axios from 'axios';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:4000';
const EMAIL = process.env.AGENT_EMAIL || 'admin@eha.local';
const PASSWORD = process.env.AGENT_PASSWORD || 'admin';
const SITE_ID = process.env.SITE_ID || undefined; // optional
const IFACE = process.env.WG_IFACE || `ehazone-${SITE_ID || 'site'}`;
const DATA_DIR = path.join(os.homedir(), '.ehazone', 'agent');
const PRIV_FILE = path.join(DATA_DIR, 'privatekey');
const PUB_FILE = path.join(DATA_DIR, 'publickey');
const DEVICE_FILE = path.join(DATA_DIR, 'device.json');

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function generateKeys() {
  ensureDir(DATA_DIR);
  if (fs.existsSync(PRIV_FILE) && fs.existsSync(PUB_FILE)) {
    return {
      privateKey: fs.readFileSync(PRIV_FILE, 'utf8').trim(),
      publicKey: fs.readFileSync(PUB_FILE, 'utf8').trim()
    };
  }
  const priv = execSync('wg genkey').toString().trim();
  const pub = execSync(`echo "${priv}" | wg pubkey`).toString().trim();
  fs.writeFileSync(PRIV_FILE, priv, { mode: 0o600 });
  fs.writeFileSync(PUB_FILE, pub);
  return { privateKey: priv, publicKey: pub };
}

async function login() {
  const res = await axios.post(`${SERVER_URL}/auth/login`, { email: EMAIL, password: PASSWORD });
  return res.data.token;
}

async function registerDevice(token, publicKey) {
  const headers = { Authorization: `Bearer ${token}` };
  const res = await axios.post(`${SERVER_URL}/devices/register`, { publicKey, siteId: SITE_ID }, { headers });
  const device = res.data;
  fs.writeFileSync(DEVICE_FILE, JSON.stringify(device, null, 2));
  return device;
}

async function fetchConfig(token, deviceId) {
  const headers = { Authorization: `Bearer ${token}` };
  const res = await axios.get(`${SERVER_URL}/agent/config`, { headers, params: { deviceId } });
  return res.data;
}

function renderWgQuickConfig(cfg, privateKey) {
  const peer = cfg.peer;
  const iface = cfg.interface;
  return `
[Interface]
Address = ${iface.address}
PrivateKey = ${privateKey}
DNS = 
PersistentKeepalive = ${iface.persistentKeepalive}

[Peer]
PublicKey = ${peer.publicKey}
Endpoint = ${peer.endpoint}
AllowedIPs = ${peer.allowedIps.join(',')}
PersistentKeepalive = ${peer.persistentKeepalive}
`;
}

function upInterface(confText) {
  const confPath = `/etc/wireguard/${IFACE}.conf`;
  fs.writeFileSync(confPath, confText);
  try { execSync(`wg-quick up ${IFACE}`); } catch {}
}

async function main() {
  const { privateKey, publicKey } = generateKeys();
  const token = await login();
  const device = await registerDevice(token, publicKey);
  const cfg = await fetchConfig(token, device.id);
  const confText = renderWgQuickConfig(cfg, privateKey);
  upInterface(confText);
  setInterval(async () => {
    try {
      const newCfg = await fetchConfig(token, device.id);
      const confTextNew = renderWgQuickConfig(newCfg, privateKey);
      upInterface(confTextNew);
    } catch {}
  }, 60_000);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

