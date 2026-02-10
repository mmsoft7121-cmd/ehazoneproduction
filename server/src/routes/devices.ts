import { Router, Request, Response, NextFunction } from 'express';
import { DeviceService } from '../services/DeviceService.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate, DeviceRegisterSchema } from '../utils/validation.js';
import { logger } from '../logger.js';

export const createDeviceRoutes = (deviceService: DeviceService) => {
  const router = Router();

  /**
   * POST /devices/register
   * Register a new device for the authenticated user
   */
  router.post(
    '/register',
    authMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(DeviceRegisterSchema, req.body);
        const device = await deviceService.registerDevice(
          req.user!.sub,
          body.siteId,
          body.publicKey,
          body.name,
        );

        res.status(201).json({
          success: true,
          data: device,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /devices/config/:deviceId
   * Get device configuration for connecting to gateway
   */
  router.get(
    '/config/:deviceId',
    authMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const config = await deviceService.getDeviceConfig(req.params.deviceId, req.user!.sub);

        res.json({
          success: true,
          data: config,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /devices
   * List devices for authenticated user
   */
  router.get('/', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const devices = await deviceService.listDevicesForUser(req.user!.sub);

      res.json({
        success: true,
        data: {
          devices,
          total: devices.length,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * DELETE /devices/:deviceId
   * Revoke a device
   */
  router.delete(
    '/:deviceId',
    authMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const device = await deviceService.revokeDevice(req.params.deviceId, req.user!.sub);

        res.json({
          success: true,
          data: { id: device.id, status: device.status },
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
};
