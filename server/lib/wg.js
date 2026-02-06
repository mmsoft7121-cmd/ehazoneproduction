export function buildAgentConfig({ device, gateway, resources }) {
  const allowedIps = resources.map(r => r.cidr);
  return {
    interface: {
      address: `${device.vpnIp}/32`,
      dns: [],
      privateKeyManagedOnDevice: true,
      persistentKeepalive: 25
    },
    peer: {
      publicKey: gateway.publicKey,
      endpoint: gateway.endpoint,
      allowedIps,
      persistentKeepalive: 25
    }
  };
}

import { db } from './db.js';

export function buildGatewayConfigForSite(siteId, devices = [], gatewayListenPort = 51820) {
  const list = devices && devices.length ? devices : db.listDevicesForSite(siteId);
  const peers = list.map(d => ({
    publicKey: d.publicKey,
    allowedIps: [`${d.vpnIp}/32`],
    persistentKeepalive: 25
  }));
  return peers;
}
