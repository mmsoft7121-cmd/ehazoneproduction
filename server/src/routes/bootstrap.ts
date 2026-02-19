import { Router, Request, Response, NextFunction } from 'express';
import { UserService } from '../services/UserService.js';
import { validate, BootstrapAdminSchema } from '../utils/validation.js';
import { config } from '../config.js';
import { UnauthorizedError } from '../types.js';

export const createBootstrapRoutes = (userService: UserService) => {
  const router = Router();

  router.post('/admin', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.header('x-bootstrap-token');
      if (!token || token !== config.bootstrapToken) {
        throw new UnauthorizedError('Invalid bootstrap token');
      }

      const body = validate(BootstrapAdminSchema, req.body);
      const user = await userService.bootstrapAdmin(body.email, body.name, body.password);

      res.status(201).json({
        success: true,
        data: user,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
};
