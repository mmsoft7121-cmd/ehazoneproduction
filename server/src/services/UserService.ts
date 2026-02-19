import { PrismaClient } from '@prisma/client';
import { password, tokens } from '../utils/auth.js';
import { UnauthorizedError, NotFoundError, ConflictError, AuthTokens } from '../types.js';
import { logger } from '../logger.js';

export class UserService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Authenticate user with email and password
   */
  async login(email: string, plainPassword: string): Promise<{ user: any; tokens: AuthTokens }> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      logger.warn({ email }, 'Login failed: user not found');
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      logger.warn({ email }, 'Login failed: user disabled');
      throw new UnauthorizedError('User account is disabled');
    }

    const isPasswordValid = await password.compare(plainPassword, user.passwordHash);

    if (!isPasswordValid) {
      logger.warn({ email }, 'Login failed: invalid password');
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const authTokens = tokens.generateTokenPair(user.id, user.email, user.role);

    // Create session
    await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshToken: authTokens.refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    logger.info({ email }, 'User login successful');

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      tokens: authTokens,
    };
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      tokens.verifyRefreshToken(refreshToken);

      // Verify session exists and is not revoked
      const session = await this.prisma.session.findUnique({
        where: { refreshToken },
        include: { user: true },
      });

      if (!session || session.revokedAt) {
        throw new UnauthorizedError('Refresh token is invalid or revoked');
      }
      if (session.expiresAt < new Date()) {
        throw new UnauthorizedError('Refresh token has expired');
      }

      const user = session.user;
      const newTokens = tokens.generateTokenPair(user.id, user.email, user.role);

      // Update session with new refresh token
      await this.prisma.session.update({
        where: { id: session.id },
        data: {
          refreshToken: newTokens.refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      logger.info({ userId: user.id }, 'Token refreshed');

      return newTokens;
    } catch (err) {
      if (err instanceof UnauthorizedError) throw err;
      throw new UnauthorizedError('Failed to refresh token');
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    };
  }

  /**
   * List all users (admin only)
   */
  async listUsers(page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
        },
      }),
      this.prisma.user.count(),
    ]);

    return {
      items: users,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Create new user (admin only)
   */
  async createUser(email: string, name: string, plainPassword: string, role: string = 'USER') {
    // Check if user already exists
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      throw new ConflictError(`User with email ${email} already exists`);
    }

    const passwordHash = await password.hash(plainPassword);

    const user = await this.prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: role as any,
      },
    });

    logger.info({ email }, 'User created');

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  async getRecentFailedLoginAttempts(email: string, ip: string, windowMs: number): Promise<number> {
    const since = new Date(Date.now() - windowMs);
    return this.prisma.auditLog.count({
      where: {
        action: 'USER_LOGIN_FAILED',
        actor: email.toLowerCase(),
        createdAt: {
          gte: since,
        },
        metadata: {
          path: ['ip'],
          equals: ip,
        },
      },
    });
  }

  async recordLoginFailure(email: string, ip: string): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'USER_LOGIN_FAILED',
          actor: email.toLowerCase(),
          metadata: {
            ip,
            email: email.toLowerCase(),
          },
          severity: 'WARNING',
        },
      });
    } catch (err) {
      logger.error({ email, ip, error: err }, 'Failed to record login failure audit');
    }
  }

  async recordLoginSuccess(userId: string, email: string, ip: string): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          action: 'USER_LOGIN_SUCCESS',
          actor: email.toLowerCase(),
          userId,
          metadata: {
            ip,
            email: email.toLowerCase(),
          },
          severity: 'INFO',
        },
      });
    } catch (err) {
      logger.error({ userId, email, ip, error: err }, 'Failed to record login success audit');
    }
  }

  /**
   * Login using trusted external identity (OIDC).
   * Creates a local user on first sign-in.
   */
  async loginWithOidc(email: string, name?: string): Promise<{ user: any; tokens: AuthTokens }> {
    let user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      const generatedPassword = `oidc-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const passwordHash = await password.hash(generatedPassword);
      user = await this.prisma.user.create({
        data: {
          email,
          name: name || email.split('@')[0] || 'OIDC User',
          passwordHash,
          role: 'USER',
          status: 'ACTIVE',
        },
      });
      logger.info({ email }, 'Provisioned local user from OIDC identity');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedError('User account is disabled');
    }

    const authTokens = tokens.generateTokenPair(user.id, user.email, user.role);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshToken: authTokens.refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        name: name && name.trim().length > 0 ? name : user.name,
      },
    });

    logger.info({ email }, 'OIDC login successful');

    return {
      user: {
        id: user.id,
        email: user.email,
        name: name && name.trim().length > 0 ? name : user.name,
        role: user.role,
      },
      tokens: authTokens,
    };
  }

  /**
   * One-time admin bootstrap. Only works when no users exist.
   */
  async bootstrapAdmin(email: string, name: string, plainPassword: string) {
    const existingUsers = await this.prisma.user.count();
    if (existingUsers > 0) {
      throw new ConflictError('Bootstrap is disabled after initial setup');
    }

    const passwordHash = await password.hash(plainPassword);
    const user = await this.prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    logger.info({ email }, 'Initial admin bootstrapped');

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    };
  }

  /**
   * Record audit log
   */
  async recordAuditLog(
    action: string,
    userId: string | null,
    metadata: Record<string, any> = {},
  ) {
    try {
      const user = userId ? await this.prisma.user.findUnique({ where: { id: userId } }) : null;

      await this.prisma.auditLog.create({
        data: {
          action,
          actor: user?.email,
          userId: userId || undefined,
          metadata,
          severity: 'INFO',
        },
      });
    } catch (err) {
      logger.error({ action, userId, error: err }, 'Failed to record audit log');
    }
  }
}
