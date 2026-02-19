import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { UnauthorizedError, JwtPayload, GatewayJwtPayload } from '../types.js';
import { tokens } from '../utils/auth.js';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      gateway?: GatewayJwtPayload;
    }
  }
}

export const authMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);

  if (!token) {
    throw new UnauthorizedError('Missing authorization token');
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }
};

export const optionalAuthMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);

  if (token) {
    try {
      const payload = jwt.verify(token, config.jwtSecret) as JwtPayload;
      req.user = payload;
    } catch (err) {
      // Just ignore invalid token for optional auth
    }
  }

  next();
};

export const adminOnlyMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    throw new UnauthorizedError('Admin access required');
  }
  next();
};

export const gatewayProvisioningMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const token = req.header('x-gateway-token');

  if (!token) {
    throw new UnauthorizedError('Missing gateway token');
  }

  const expected = Buffer.from(config.gatewayApiToken);
  const supplied = Buffer.from(token);

  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
    throw new UnauthorizedError('Invalid gateway token');
  }

  next();
};

export const gatewayAuthMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);

  if (!token) {
    throw new UnauthorizedError('Missing gateway bearer token');
  }

  try {
    const payload = tokens.verifyGatewayToken(token);
    if (payload.type !== 'gateway') {
      throw new UnauthorizedError('Invalid gateway token type');
    }
    req.gateway = payload;
    next();
  } catch {
    throw new UnauthorizedError('Invalid or expired gateway token');
  }
};

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}
