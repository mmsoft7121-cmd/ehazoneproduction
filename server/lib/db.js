import crypto from 'crypto';

function cidrBase(cidr) {
  const [net, bits] = cidr.split('/');
  return { net, bits: Number(bits) };
}

const store = {
  sites: [
    { id: 'abuja', name: 'Abuja', vpnCidr: '100.64.10.0/24' },
    { id: 'kano', name: 'Kano', vpnCidr: '100.64.20.0/24' },
    { id: 'borno', name: 'Borno', vpnCidr: '100.64.30.0/24' }
  ],
  gateways: [],
  resources: [
    { id: 'r-abuja-wan', siteId: 'abuja', name: 'Abuja IP Network', cidr: '10.10.0.0/16' },
    { id: 'r-kano-wan', siteId: 'kano', name: 'Kano IP Network', cidr: '10.20.0.0/16' },
    { id: 'r-borno-wan', siteId: 'borno', name: 'Borno IP Network', cidr: '10.30.0.0/16' }
  ],
  policies: [
    { id: 'p1', actorEmail: 'admin@eha.local', siteId: 'abuja', resourceIds: ['r-abuja-wan'] },
    { id: 'p2', actorEmail: 'admin@eha.local', siteId: 'kano', resourceIds: ['r-kano-wan'] },
    { id: 'p3', actorEmail: 'user@eha.local', siteId: 'kano', resourceIds: ['r-kano-wan'] }
  ],
  actors: [
    { email: 'admin@eha.local', role: 'admin', password: 'admin' },
    { email: 'user@eha.local', role: 'user', password: 'admin' }
  ],
  devices: [],
  ipAlloc: {
    abuja: 2,
    kano: 2,
    borno: 2
  }
};

function nextIp(siteId) {
  const site = store.sites.find(s => s.id === siteId);
  if (!site) throw new Error('site_not_found');
  const base = cidrBase(site.vpnCidr).net.split('.').map(Number);
  const host = store.ipAlloc[siteId] || 2;
  store.ipAlloc[siteId] = host + 1;
  return `${base[0]}.${base[1]}.${base[2]}.${host}`;
}

export const db = {
  authenticate(email, password) {
    const a = store.actors.find(x => x.email === email && x.password === password);
    return !!a;
  },
  getSiteById(id) {
    return store.sites.find(s => s.id === id);
  },
  resolveSiteForActor(email) {
    const p = store.policies.find(x => x.actorEmail === email);
    return p ? p.siteId : store.sites[0].id;
  },
  registerGateway({ siteId, name, publicKey, endpoint, listenPort }) {
    const id = crypto.randomUUID();
    const gw = { id, siteId, name, publicKey, endpoint, listenPort, lastHeartbeatAt: Date.now(), status: 'ok' };
    store.gateways = store.gateways.filter(g => g.siteId !== siteId).concat(gw);
    return gw;
  },
  updateGatewayHeartbeat(gatewayId, status) {
    const gw = store.gateways.find(g => g.id === gatewayId);
    if (gw) {
      gw.lastHeartbeatAt = Date.now();
      gw.status = status;
    }
  },
  getGatewayForSite(siteId) {
    return store.gateways.find(g => g.siteId === siteId);
  },
  getGatewayById(id) {
    return store.gateways.find(g => g.id === id);
  },
  registerDevice({ publicKey, siteId, actorEmail }) {
    const id = crypto.randomUUID();
    const vpnIp = nextIp(siteId);
    const device = { id, actorEmail, publicKey, vpnIp, siteId, createdAt: new Date().toISOString() };
    store.devices.push(device);
    return device;
  },
  getDeviceById(id) {
    return store.devices.find(d => d.id === id);
  },
  getAllowedResourcesForActorAtSite(actorEmail, siteId) {
    const p = store.policies.filter(x => x.actorEmail === actorEmail && x.siteId === siteId);
    const ids = new Set(p.flatMap(x => x.resourceIds));
    return store.resources.filter(r => ids.has(r.id));
  },
  listDevicesForSite(siteId) {
    return store.devices.filter(d => d.siteId === siteId);
  },
  snapshot() {
    return JSON.parse(JSON.stringify(store));
  }
};

