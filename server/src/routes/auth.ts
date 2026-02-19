import { Router, Request, Response, NextFunction } from 'express';
import { UserService } from '../services/UserService.js';
import { validate, LoginSchema, OidcExchangeSchema, RefreshTokenSchema } from '../utils/validation.js';
import { AppError, NotFoundError, UnauthorizedError, ValidationError } from '../types.js';
import { authMiddleware } from '../middleware/auth.js';
import { loginRateLimit } from '../middleware/rateLimit.js';
import { getOidcProviders, verifyProviderIdToken } from '../utils/oidc.js';

export const createAuthRoutes = (userService: UserService) => {
  const router = Router();

  /**
   * POST /auth/login
   * Authenticate user with email and password
   */
  router.post('/login', loginRateLimit(), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = validate(LoginSchema, req.body);
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      const recentFailures = await userService.getRecentFailedLoginAttempts(
        body.email,
        clientIp,
        15 * 60 * 1000,
      );

      if (recentFailures >= 10) {
        throw new AppError('Too many failed login attempts. Please retry later.', 429, 'RATE_LIMITED');
      }

      const { user, tokens } = await userService.login(body.email, body.password);
      await userService.recordLoginSuccess(user.id, user.email, clientIp);

      res.json({
        success: true,
        data: {
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: tokens.expiresIn,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /auth/refresh
   * Refresh access token using refresh token
   */
  router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = validate(RefreshTokenSchema, req.body);
      const tokens = await userService.refreshToken(body.refreshToken);

      res.json({
        success: true,
        data: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: tokens.expiresIn,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /auth/me
   * Get current authenticated user
   */
  router.get('/me', authMiddleware, (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new ValidationError('User not authenticated');
      }

      res.json({
        success: true,
        data: {
          id: req.user.sub,
          email: req.user.email,
          role: req.user.role,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/providers', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        providers: getOidcProviders(),
      },
      timestamp: new Date().toISOString(),
    });
  });

  router.post('/exchange', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = validate(OidcExchangeSchema, req.body);
      const provider = getOidcProviders().find((p) => p.id === body.provider);

      if (!provider) {
        throw new NotFoundError(`OIDC provider '${body.provider}'`);
      }

      const payload = await verifyProviderIdToken(body.id_token, provider);
      const email = typeof payload.email === 'string' ? payload.email : '';
      const name =
        typeof payload.name === 'string'
          ? payload.name
          : typeof payload.preferred_username === 'string'
            ? payload.preferred_username
            : '';

      if (!email) {
        throw new ValidationError('OIDC token does not contain email claim');
      }

      const { user, tokens } = await userService.loginWithOidc(email, name);

      res.json({
        success: true,
        data: {
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: tokens.expiresIn,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        const email = typeof req.body?.email === 'string' ? req.body.email : 'unknown';
        const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
        await userService.recordLoginFailure(email, clientIp);
      }
      next(err);
    }
  });

  return router;
};
