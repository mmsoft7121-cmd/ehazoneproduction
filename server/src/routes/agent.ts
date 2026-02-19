import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { DeviceService } from '../services/DeviceService.js';
import { ValidationError } from '../types.js';
import { logger } from '../logger.js';

export const createAgentRoutes = (deviceService: DeviceService) => {
  const router = Router();

  router.get('/config', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const deviceId = String(req.query.deviceId || '').trim();
      if (!deviceId) {
        throw new ValidationError('deviceId query parameter is required');
      }
      const config = await deviceService.getDeviceConfig(deviceId, req.user!.sub);
      res.json({ success: true, data: config, timestamp: new Date().toISOString() });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logs', authMiddleware, (req: Request, res: Response) => {
    logger.info({ agentLog: req.body }, 'Agent log');
    res.status(202).json({ success: true, timestamp: new Date().toISOString() });
  });

  return router;
};
