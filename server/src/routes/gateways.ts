import { Router, Request, Response, NextFunction } from 'express';
import { GatewayService } from '../services/GatewayService.js';
import {
  authMiddleware,
  gatewayAuthMiddleware,
  gatewayProvisioningMiddleware,
} from '../middleware/auth.js';
import { validate, GatewayRegisterSchema, GatewayHeartbeatSchema } from '../utils/validation.js';
import { configEvents } from '../realtime/configEvents.js';
import { UnauthorizedError } from '../types.js';
import { tokens } from '../utils/auth.js';

export const createGatewayRoutes = (gatewayService: GatewayService) => {
  const router = Router();

  /**
   * POST /gateways/register
   * Register a new gateway (gateways authenticate via public key in production)
   */
  router.post(
    '/register',
    gatewayProvisioningMiddleware,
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
        const gatewayAccessToken = tokens.generateGatewayToken(gateway.id);

        res.status(201).json({
          success: true,
          data: {
            ...gateway,
            gatewayAccessToken,
          },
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
    gatewayAuthMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (req.gateway?.sub !== req.params.gatewayId) {
          throw new UnauthorizedError('Gateway token cannot access this gateway');
        }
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
   * GET /gateways/stream/:gatewayId
   * Server-sent events stream for low-latency config update notifications.
   */
  router.get(
    '/stream/:gatewayId',
    gatewayAuthMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (req.gateway?.sub !== req.params.gatewayId) {
          throw new UnauthorizedError('Gateway token cannot access this gateway');
        }
        const gateway = await gatewayService.getGatewayById(req.params.gatewayId);

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        const sendEvent = (event: string, data: unknown) => {
          res.write(`event: ${event}\n`);
          res.write(`data: ${JSON.stringify(data)}\n\n`);
        };

        sendEvent('ready', {
          gatewayId: gateway.id,
          siteId: gateway.siteId,
          at: new Date().toISOString(),
        });

        const unsubscribe = configEvents.subscribe((event) => {
          if (event.gatewayId && event.gatewayId !== gateway.id) {
            return;
          }
          if (event.siteId && event.siteId !== gateway.siteId) {
            return;
          }
          sendEvent('config_update', event);
        });

        const heartbeat = setInterval(() => {
          sendEvent('ping', { at: new Date().toISOString() });
        }, 15000);

        req.on('close', () => {
          clearInterval(heartbeat);
          unsubscribe();
          res.end();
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
    gatewayAuthMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (req.gateway?.sub !== req.params.gatewayId) {
          throw new UnauthorizedError('Gateway token cannot access this gateway');
        }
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
