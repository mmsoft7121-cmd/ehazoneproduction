import { Request, Response, NextFunction } from 'express';
import { AppError } from '../types.js';
import { logger } from '../logger.js';

export class ErrorHandler {
  static handle(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof AppError) {
      logger.warn({ error: err.message, code: err.code, status: err.statusCode });
      return res.status(err.statusCode).json({
        success: false,
        error: err.message,
        code: err.code,
        timestamp: new Date().toISOString(),
      });
    }

    if (err instanceof Error) {
      logger.error({ error: err.message, stack: err.stack });
      return res.status(500).json({
        success: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        timestamp: new Date().toISOString(),
      });
    }

    logger.error({ error: 'Unknown error', details: err });
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
      timestamp: new Date().toISOString(),
    });
  }
}
