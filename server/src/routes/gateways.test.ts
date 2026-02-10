import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app';
import { password } from '../src/utils/auth';

const prisma = new PrismaClient();
let app: any;
let testUser: any;
let testSite: any;
let accessToken: string;
let gatewayId: string;

describe('Gateways API', () => {
  beforeAll(async () => {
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
    it('should register a new gateway', async () => {
      const res = await request(app).post('/api/gateways/register').send({
        siteId: testSite.id,
        name: 'test-gateway',
        publicKey: 'gateway-public-key-1',
        endpoint: 'vpn.example.com:51820',
        listenPort: 51820,
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.publicKey).toBe('gateway-public-key-1');

      gatewayId = res.body.data.id;
    });

    it('should fail with invalid site ID', async () => {
      const res = await request(app).post('/api/gateways/register').send({
        siteId: 'invalid-site',
        name: 'test-gateway',
        publicKey: 'test-key',
        endpoint: 'vpn.example.com:51820',
        listenPort: 51820,
      });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should not allow duplicate public keys', async () => {
      const publicKey = 'unique-gw-key';

      // First registration
      await request(app).post('/api/gateways/register').send({
        siteId: testSite.id,
        name: 'gateway-1',
        publicKey,
        endpoint: 'vpn1.example.com:51820',
        listenPort: 51820,
      });

      // Second with same key should fail
      const res = await request(app).post('/api/gateways/register').send({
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
      const res = await request(app).get(`/api/gateways/config/${gatewayId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.gateway).toBeDefined();
      expect(res.body.data.peers).toBeDefined();
      expect(Array.isArray(res.body.data.peers)).toBe(true);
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
          publicKey: 'device-key-for-gateway-test',
          vpnIp: '100.64.50.2',
          status: 'ACTIVE',
          gatewayId,
        },
      });

      // Get config
      const res = await request(app).get(`/api/gateways/config/${gatewayId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.peers.length).toBeGreaterThan(0);
      expect(res.body.data.peers[0].deviceId).toBeDefined();
      expect(res.body.data.peers[0].publicKey).toBe('device-key-for-gateway-test');
    });
  });

  describe('POST /api/gateways/:gatewayId/heartbeat', () => {
    it('should update gateway heartbeat', async () => {
      const res = await request(app)
        .post(`/api/gateways/${gatewayId}/heartbeat`)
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
