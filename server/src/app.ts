import express, { Request, Response } from 'express';
import 'express-async-errors';
import helmet from 'helmet';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { config } from './config.js';
import { logger } from './logger.js';
import { ErrorHandler } from './middleware/errorHandler.js';
import { createAuthRoutes } from './routes/auth.js';
import { createDeviceRoutes } from './routes/devices.js';
import { createGatewayRoutes } from './routes/gateways.js';
import { createBootstrapRoutes } from './routes/bootstrap.js';
import { createSiteRoutes } from './routes/sites.js';
import { createResourceRoutes } from './routes/resources.js';
import { createPolicyRoutes } from './routes/policies.js';
import { createAgentRoutes } from './routes/agent.js';
import { UserService } from './services/UserService.js';
import { DeviceService } from './services/DeviceService.js';
import { GatewayService } from './services/GatewayService.js';
import { SiteService } from './services/SiteService.js';
import { ResourceService } from './services/ResourceService.js';
import { PolicyService } from './services/PolicyService.js';

export const createApp = (prisma: PrismaClient) => {
  const app = express();

  // ============================================================================
  // SECURITY MIDDLEWARE
  // ============================================================================
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin, credentials: true }));

  // ============================================================================
  // BODY PARSING
  // ============================================================================
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ limit: '10kb', extended: true }));

  // ============================================================================
  // REQUEST LOGGING
  // ============================================================================
  app.use((req: Request, _res: Response, next) => {
    logger.info(
      {
        method: req.method,
        path: req.path,
        ip: req.ip,
      },
      `${req.method} ${req.path}`,
    );
    next();
  });

  // ============================================================================
  // HEALTH CHECK
  // ============================================================================
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // ============================================================================
  // INITIALIZE SERVICES
  // ============================================================================
  const userService = new UserService(prisma);
  const deviceService = new DeviceService(prisma);
  const gatewayService = new GatewayService(prisma);
  const siteService = new SiteService(prisma);
  const resourceService = new ResourceService(prisma);
  const policyService = new PolicyService(prisma);

  // ============================================================================
  // ROUTES
  // ============================================================================
  app.use('/api/auth', createAuthRoutes(userService));
  app.use('/api/bootstrap', createBootstrapRoutes(userService));
  app.use('/api/sites', createSiteRoutes(siteService));
  app.use('/api/resources', createResourceRoutes(resourceService));
  app.use('/api/policies', createPolicyRoutes(policyService));
  app.use('/api/devices', createDeviceRoutes(deviceService));
  app.use('/api/gateways', createGatewayRoutes(gatewayService));
  app.use('/api/agent', createAgentRoutes(deviceService));

  // ============================================================================
  // NOT FOUND HANDLER
  // ============================================================================
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: 'Endpoint not found',
      code: 'NOT_FOUND',
      timestamp: new Date().toISOString(),
    });
  });

  // ============================================================================
  // ERROR HANDLER (MUST BE LAST)
  // ============================================================================
  app.use(ErrorHandler.handle);

  return app;
};
