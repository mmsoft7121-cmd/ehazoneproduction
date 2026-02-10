import { Router, Request, Response, NextFunction } from 'express';
import { GatewayService } from '../services/GatewayService.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate, GatewayRegisterSchema, GatewayHeartbeatSchema } from '../utils/validation.js';
import { logger } from '../logger.js';

export const createGatewayRoutes = (gatewayService: GatewayService) => {
  const router = Router();

  /**
   * POST /gateways/register
   * Register a new gateway (gateways authenticate via public key in production)
   */
  router.post(
    '/register',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(GatewayRegisterSchema, req.body);
        const gateway = await gatewayService.registerGateway(
          body.siteId,
          body.name,
          body.publicKey,
          body.endpoint,
          body.listenPort,
        );

        res.status(201).json({
          success: true,
          data: gateway,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /gateways/config/:gatewayId
   * Get gateway configuration (list of peers and their AllowedIPs)
   */
  router.get(
    '/config/:gatewayId',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const config = await gatewayService.getGatewayConfig(req.params.gatewayId);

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
   * POST /gateways/:gatewayId/heartbeat
   * Gateway sends heartbeat to indicate status
   */
  router.post(
    '/:gatewayId/heartbeat',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body = validate(GatewayHeartbeatSchema, req.body);
        const gateway = await gatewayService.updateHeartbeat(
          req.params.gatewayId,
          body.status || 'ONLINE',
        );

        res.json({
          success: true,
          data: { id: gateway.id, status: gateway.status },
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /gateways
   * List all gateways (authenticated users only, can be restricted by role)
   */
  router.get(
    '/',
    authMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const page = parseInt(req.query.page as string) || 1;
        const pageSize = parseInt(req.query.pageSize as string) || 20;

        const result = await gatewayService.listAllGateways(page, pageSize);

        res.json({
          success: true,
          data: result,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /gateways/:gatewayId
   * Get gateway details
   */
  router.get(
    '/:gatewayId',
    authMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const gateway = await gatewayService.getGatewayById(req.params.gatewayId);

        res.json({
          success: true,
          data: gateway,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
};
