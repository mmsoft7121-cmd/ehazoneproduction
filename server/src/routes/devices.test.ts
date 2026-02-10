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

    // Login to get token
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'device-test@eha.local',
      password: 'password',
    });

    accessToken = loginRes.body.data.accessToken;
  });

  afterAll(async () => {
    await prisma.device.deleteMany({});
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
          publicKey: 'test-public-key-1',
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
        publicKey: 'test-key',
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
          publicKey: 'test-key',
          siteId: 'invalid-site-id',
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('should not allow duplicate public keys', async () => {
      const publicKey = 'unique-test-key';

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
          publicKey: 'config-test-key',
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
          publicKey: 'revoke-test-key',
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
});
