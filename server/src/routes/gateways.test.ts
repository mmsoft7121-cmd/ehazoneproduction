import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../app';
import { password } from '../utils/auth';

const prisma = new PrismaClient();
let app: any;
let testUser: any;
let testSite: any;
let accessToken: string;
let gatewayId: string;
let gatewayAccessToken: string;
const gatewayToken = 'test-gateway-token';
const wgKey = (ch: string): string => `${ch.repeat(43)}=`;

describe('Gateways API', () => {
  beforeAll(async () => {
    process.env.GATEWAY_API_TOKEN = gatewayToken;
    app = createApp(prisma);

    // Create test user
    const hashedPassword = await password.hash('password');
    testUser = await prisma.user.create({
      data: {
        email: 'gateway-test@eha.local',
        name: 'Gateway Test User',
        passwordHash: hashedPassword,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    // Create test site
    testSite = await prisma.site.create({
      data: {
        name: 'Gateway Test Site',
        vpnCidr: '100.64.50.0/24',
      },
    });

    // Login to get token
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'gateway-test@eha.local',
      password: 'password',
    });

    accessToken = loginRes.body.data.accessToken;
  });

  afterAll(async () => {
    await prisma.device.deleteMany({});
    await prisma.gateway.deleteMany({});
    await prisma.site.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  describe('POST /api/gateways/register', () => {
    it('should fail without gateway token', async () => {
      const res = await request(app).post('/api/gateways/register').send({
        siteId: testSite.id,
        name: 'unauthorized-gateway',
        publicKey: wgKey('A'),
        endpoint: 'vpn.example.com:51820',
        listenPort: 51820,
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should register a new gateway', async () => {
      const res = await request(app)
        .post('/api/gateways/register')
        .set('x-gateway-token', gatewayToken)
        .send({
          siteId: testSite.id,
          name: 'test-gateway',
          publicKey: wgKey('B'),
          endpoint: 'vpn.example.com:51820',
          listenPort: 51820,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.publicKey).toBe(wgKey('B'));
      expect(res.body.data.gatewayAccessToken).toBeDefined();

      gatewayId = res.body.data.id;
      gatewayAccessToken = res.body.data.gatewayAccessToken;
    });

    it('should fail with invalid site ID', async () => {
      const res = await request(app)
        .post('/api/gateways/register')
        .set('x-gateway-token', gatewayToken)
        .send({
          siteId: 'invalid-site',
          name: 'test-gateway',
          publicKey: wgKey('C'),
          endpoint: 'vpn.example.com:51820',
          listenPort: 51820,
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should not allow duplicate public keys', async () => {
      const publicKey = wgKey('D');

      // First registration
      await request(app)
        .post('/api/gateways/register')
        .set('x-gateway-token', gatewayToken)
        .send({
          siteId: testSite.id,
          name: 'gateway-1',
          publicKey,
          endpoint: 'vpn1.example.com:51820',
          listenPort: 51820,
        });

      // Second with same key should fail
      const res = await request(app)
        .post('/api/gateways/register')
        .set('x-gateway-token', gatewayToken)
        .send({
          siteId: testSite.id,
          name: 'gateway-2',
          publicKey,
          endpoint: 'vpn2.example.com:51820',
          listenPort: 51820,
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/gateways/config/:gatewayId', () => {
    it('should get gateway configuration', async () => {
      const res = await request(app)
        .get(`/api/gateways/config/${gatewayId}`)
        .set('Authorization', `Bearer ${gatewayAccessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.gateway).toBeDefined();
      expect(res.body.data.peers).toBeDefined();
      expect(Array.isArray(res.body.data.peers)).toBe(true);
    });

    it('should reject token for a different gateway', async () => {
      const secondSite = await prisma.site.create({
        data: {
          name: `Gateway Test Site 2 ${Date.now()}`,
          vpnCidr: '100.64.60.0/24',
        },
      });

      const secondGatewayRes = await request(app)
        .post('/api/gateways/register')
        .set('x-gateway-token', gatewayToken)
        .send({
          siteId: secondSite.id,
          name: 'second-gateway',
          publicKey: wgKey('E'),
          endpoint: 'vpn2.example.com:51820',
          listenPort: 51820,
        });

      const secondGatewayToken = secondGatewayRes.body.data.gatewayAccessToken;
      expect(secondGatewayToken).toBeDefined();

      const deniedRes = await request(app)
        .get(`/api/gateways/config/${gatewayId}`)
        .set('Authorization', `Bearer ${secondGatewayToken}`);

      expect(deniedRes.status).toBe(401);
      expect(deniedRes.body.success).toBe(false);
    });

    it('should include peers in configuration', async () => {
      // Register a device first
      const user = await prisma.user.create({
        data: {
          email: `device-user@eha.local`,
          name: 'Device User',
          passwordHash: await password.hash('password'),
          role: 'USER',
          status: 'ACTIVE',
        },
      });

      await prisma.device.create({
        data: {
          userId: user.id,
          siteId: testSite.id,
          name: 'test-device',
          publicKey: wgKey('F'),
          vpnIp: '100.64.50.2',
          status: 'ACTIVE',
          gatewayId,
        },
      });

      // Get config
      const res = await request(app)
        .get(`/api/gateways/config/${gatewayId}`)
        .set('Authorization', `Bearer ${gatewayAccessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.peers.length).toBeGreaterThan(0);
      expect(res.body.data.peers[0].deviceId).toBeDefined();
      expect(res.body.data.peers[0].publicKey).toBe(wgKey('F'));
    });
  });

  describe('POST /api/gateways/:gatewayId/heartbeat', () => {
    it('should update gateway heartbeat', async () => {
      const res = await request(app)
        .post(`/api/gateways/${gatewayId}/heartbeat`)
        .set('Authorization', `Bearer ${gatewayAccessToken}`)
        .send({
          status: 'ONLINE',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ONLINE');
    });

    it('should accept ONLINE, OFFLINE, and DEGRADED statuses', async () => {
      for (const status of ['ONLINE', 'OFFLINE', 'DEGRADED']) {
        const res = await request(app)
          .post(`/api/gateways/${gatewayId}/heartbeat`)
          .set('Authorization', `Bearer ${gatewayAccessToken}`)
          .send({ status });

        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe(status);
      }
    });
  });

  describe('GET /api/gateways', () => {
    it('should list gateways with authentication', async () => {
      const res = await request(app)
        .get('/api/gateways')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toBeDefined();
      expect(Array.isArray(res.body.data.items)).toBe(true);
    });

    it('should fail without authentication', async () => {
      const res = await request(app).get('/api/gateways');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/api/gateways?page=1&pageSize=10')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.page).toBe(1);
      expect(res.body.data.pageSize).toBe(10);
      expect(res.body.data.totalPages).toBeDefined();
    });
  });

  describe('GET /api/gateways/:gatewayId', () => {
    it('should get gateway details', async () => {
      const res = await request(app)
        .get(`/api/gateways/${gatewayId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(gatewayId);
      expect(res.body.data.name).toBe('test-gateway');
    });
  });
});
