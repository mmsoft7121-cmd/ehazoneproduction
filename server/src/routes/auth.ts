import { Router, Request, Response, NextFunction } from 'express';
import { UserService } from '../services/UserService.js';
import { validate, LoginSchema, RefreshTokenSchema } from '../utils/validation.js';
import { ValidationError, AppError } from '../types.js';
import { logger } from '../logger.js';

export const createAuthRoutes = (userService: UserService) => {
  const router = Router();

  /**
   * POST /auth/login
   * Authenticate user with email and password
   */
  router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = validate(LoginSchema, req.body);
      const { user, tokens } = await userService.login(body.email, body.password);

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
  router.get('/me', (req: Request, res: Response, next: NextFunction) => {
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

  return router;
};
