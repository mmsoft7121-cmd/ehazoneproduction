import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../app';
import { password } from '../utils/auth';

const prisma = new PrismaClient();
let app: any;
let testUser: any;
let testSite: any;
let testGateway: any;
let accessToken: string;

const wgKey = (ch: string): string => `${ch.repeat(43)}=`;

describe('Devices API', () => {
  beforeAll(async () => {
    app = createApp(prisma);

    // Create test user
    const hashedPassword = await password.hash('password');
    testUser = await prisma.user.create({
      data: {
        email: 'device-test@eha.local',
        name: 'Device Test User',
        passwordHash: hashedPassword,
        role: 'USER',
        status: 'ACTIVE',
      },
    });

    // Create test site
    testSite = await prisma.site.create({
      data: {
        name: 'Test Site',
        vpnCidr: '100.64.100.0/24',
        dnsServers: ['8.8.8.8'],
      },
    });

    testGateway = await prisma.gateway.create({
      data: {
        siteId: testSite.id,
        name: 'devices-test-gateway',
        publicKey: wgKey('G'),
        endpoint: 'gw.devices.test:51820',
        listenPort: 51820,
        status: 'ONLINE',
      },
    });

    // Login to get token
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'device-test@eha.local',
      password: 'password',
    });

    accessToken = loginRes.body.data.accessToken;
  });

  afterAll(async () => {
    await prisma.device.deleteMany({});
    await prisma.policy.deleteMany({});
    await prisma.resource.deleteMany({});
    await prisma.gateway.deleteMany({});
    await prisma.site.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  describe('POST /api/devices/register', () => {
    it('should register a new device', async () => {
      const res = await request(app)
        .post('/api/devices/register')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          publicKey: wgKey('A'),
          siteId: testSite.id,
          name: 'test-device',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.vpnIp).toBeDefined();
      expect(res.body.data.vpnIp).toMatch(/^100\.64\.100\./);
    });

    it('should fail without authentication', async () => {
      const res = await request(app).post('/api/devices/register').send({
        publicKey: wgKey('B'),
        siteId: testSite.id,
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail with invalid site ID', async () => {
      const res = await request(app)
        .post('/api/devices/register')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          publicKey: wgKey('C'),
          siteId: 'invalid-site-id',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should not allow duplicate public keys', async () => {
      const publicKey = wgKey('D');

      // First registration
      await request(app)
        .post('/api/devices/register')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          publicKey,
          siteId: testSite.id,
        });

      // Second registration with same key should fail
      const res = await request(app)
        .post('/api/devices/register')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          publicKey,
          siteId: testSite.id,
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/devices', () => {
    it('should list user devices', async () => {
      const res = await request(app)
        .get('/api/devices')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.devices)).toBe(true);
      expect(res.body.data.total > 0).toBe(true);
    });

    it('should fail without authentication', async () => {
      const res = await request(app).get('/api/devices');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/devices/config/:deviceId', () => {
    it('should get device configuration', async () => {
      // First register a device
      const registerRes = await request(app)
        .post('/api/devices/register')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          publicKey: wgKey('E'),
          siteId: testSite.id,
        });

      const deviceId = registerRes.body.data.id;

      // Get config
      const res = await request(app)
        .get(`/api/devices/config/${deviceId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.device).toBeDefined();
      expect(res.body.data.gateway).toBeDefined();
      expect(res.body.data.siteId).toBe(testSite.id);
    });
  });

  describe('DELETE /api/devices/:deviceId', () => {
    it('should revoke a device', async () => {
      // Register device
      const registerRes = await request(app)
        .post('/api/devices/register')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          publicKey: wgKey('F'),
          siteId: testSite.id,
        });

      const deviceId = registerRes.body.data.id;

      // Revoke device
      const res = await request(app)
        .delete(`/api/devices/${deviceId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('REVOKED');
    });
  });

  describe('Policy evaluation', () => {
    it('should enforce deny precedence over allow', async () => {
      const resource = await prisma.resource.create({
        data: {
          siteId: testSite.id,
          name: `deny-resource-${Date.now()}`,
          address: '10.55.0.0/24',
          resourceType: 'network',
        },
      });

      await prisma.policy.create({
        data: {
          siteId: testSite.id,
          name: `allow-policy-${Date.now()}`,
          effect: 'ALLOW',
          userEmails: [testUser.email],
          resourceIds: [resource.id],
          priority: 100,
          enabled: true,
          resources: {
            connect: [{ id: resource.id }],
          },
        },
      });

      await prisma.policy.create({
        data: {
          siteId: testSite.id,
          name: `deny-policy-${Date.now()}`,
          effect: 'DENY',
          userEmails: [testUser.email],
          resourceIds: [resource.id],
          priority: 200,
          enabled: true,
          resources: {
            connect: [{ id: resource.id }],
          },
        },
      });

      const registerRes = await request(app)
        .post('/api/devices/register')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          publicKey: wgKey('H'),
          siteId: testSite.id,
          name: `deny-device-${Date.now()}`,
        });

      const deviceId = registerRes.body.data.id;
      const configRes = await request(app)
        .get(`/api/devices/config/${deviceId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(configRes.status).toBe(200);
      expect(configRes.body.data.gateway.publicKey).toBe(testGateway.publicKey);
      expect(configRes.body.data.allowedIps).not.toContain(resource.address);
    });
  });
});
