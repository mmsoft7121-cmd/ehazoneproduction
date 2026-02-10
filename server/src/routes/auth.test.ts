import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app';
import { password } from '../src/utils/auth';

const prisma = new PrismaClient();
let app: any;
let testUser: any;
let testAdmin: any;
let authTokens: any;

describe('Authentication API', () => {
  beforeAll(async () => {
    // Setup
    app = createApp(prisma);

    // Create test admin
    const hashedPassword = await password.hash('admin-password');
    testAdmin = await prisma.user.create({
      data: {
        email: 'test-admin@eha.local',
        name: 'Test Admin',
        passwordHash: hashedPassword,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    // Create test user
    const userHashedPassword = await password.hash('user-password');
    testUser = await prisma.user.create({
      data: {
        email: 'test-user@eha.local',
        name: 'Test User',
        passwordHash: userHashedPassword,
        role: 'USER',
        status: 'ACTIVE',
      },
    });
  });

  afterAll(async () => {
    // Cleanup
    await prisma.user.deleteMany({});
    await prisma.session.deleteMany({});
    await prisma.$disconnect();
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'test-admin@eha.local',
        password: 'admin-password',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('test-admin@eha.local');
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();

      authTokens = res.body.data;
    });

    it('should fail with invalid password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'test-admin@eha.local',
        password: 'wrong-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail with non-existent email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nonexistent@eha.local',
        password: 'any-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should refresh token with valid refresh token', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'test-admin@eha.local',
        password: 'admin-password',
      });

      const { refreshToken } = loginRes.body.data;

      const res = await request(app).post('/api/auth/refresh').send({
        refreshToken,
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.accessToken).not.toBe(loginRes.body.data.accessToken);
    });

    it('should fail with invalid refresh token', async () => {
      const res = await request(app).post('/api/auth/refresh').send({
        refreshToken: 'invalid-token',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should get current user with valid token', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'test-admin@eha.local',
        password: 'admin-password',
      });

      const { accessToken } = loginRes.body.data;

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('test-admin@eha.local');
      expect(res.body.data.role).toBe('ADMIN');
    });

    it('should fail without authorization header', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
