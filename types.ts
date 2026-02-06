
export enum UserRole {
  ADMIN = 'admin',
  USER = 'user'
}

export interface Actor {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'active' | 'disabled';
  lastUpdated: string;
}

export interface Site {
  id: string;
  name: string;
  description: string;
  gatewayCount: number;
  resourceCount: number;
}

export interface Gateway {
  id: string;
  siteId: string;
  name: string;
  publicIp: string;
  listenPort: number;
  publicKey: string;
  status: 'online' | 'offline';
}

export interface Resource {
  id: string;
  siteId: string;
  siteName?: string;
  name: string;
  address: string;
}

export interface Client {
  id: string;
  actorId: string;
  actorName?: string;
  name: string;
  publicKey: string;
  vpnIp: string;
  createdAt: string;
}

export interface Policy {
  id: string;
  actorId: string;
  actorName?: string;
  resourceId: string;
  resourceName?: string;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  actorCount: number;
}
