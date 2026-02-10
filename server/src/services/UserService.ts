import { PrismaClient } from '@prisma/client';
import { password, tokens } from '../utils/auth.js';
import { UnauthorizedError, NotFoundError, ConflictError, AuthTokens, JwtPayload } from '../types.js';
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
      const payload = tokens.verifyRefreshToken(refreshToken);

      // Verify session exists and is not revoked
      const session = await this.prisma.session.findUnique({
        where: { refreshToken },
        include: { user: true },
      });

      if (!session || session.revokedAt) {
        throw new UnauthorizedError('Refresh token is invalid or revoked');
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
