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
import { UserService } from './services/UserService.js';
import { DeviceService } from './services/DeviceService.js';
import { GatewayService } from './services/GatewayService.js';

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
  app.use((req: Request, res: Response, next) => {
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
  app.get('/health', (req: Request, res: Response) => {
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

  // ============================================================================
  // ROUTES
  // ============================================================================
  app.use('/api/auth', createAuthRoutes(userService));
  app.use('/api/devices', createDeviceRoutes(deviceService));
  app.use('/api/gateways', createGatewayRoutes(gatewayService));

  // ============================================================================
  // NOT FOUND HANDLER
  // ============================================================================
  app.use((req: Request, res: Response) => {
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
