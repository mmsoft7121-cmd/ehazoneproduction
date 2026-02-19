import { Request, Response, NextFunction } from 'express';
import { AppError } from '../types.js';

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

const nowMs = (): number => Date.now();

const getClientKey = (req: Request): string => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const email =
    typeof req.body?.email === 'string' && req.body.email.length > 0
      ? req.body.email.toLowerCase()
      : 'no-email';
  return `${ip}:${email}`;
};

const consume = (key: string, windowMs: number): number => {
  const now = nowMs();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return 1;
  }

  bucket.count += 1;
  return bucket.count;
};

export const loginRateLimit = (
  maxAttempts: number = 10,
  windowMs: number = 15 * 60 * 1000,
) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const key = getClientKey(req);
    const attempts = consume(key, windowMs);

    if (attempts > maxAttempts) {
      throw new AppError('Too many login attempts. Please retry later.', 429, 'RATE_LIMITED');
    }

    next();
  };
};
