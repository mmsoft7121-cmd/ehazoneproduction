import dotenv from 'dotenv';

dotenv.config();

interface Config {
  env: string;
  port: number;
  host: string;
  databaseUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  jwtExpiresIn: number;
  jwtRefreshExpiresIn: number;
  logLevel: string;
  corsOrigin: string;
  adminEmail: string;
  adminPassword: string;
}

const getConfig = (): Config => {
  const env = process.env.NODE_ENV || 'development';
  const port = parseInt(process.env.PORT || '4000', 10);
  const host = process.env.HOST || '0.0.0.0';
  const databaseUrl = process.env.DATABASE_URL;
  const jwtSecret = process.env.JWT_SECRET;
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;
  const jwtExpiresIn = parseInt(process.env.JWT_EXPIRES_IN || '3600', 10);
  const jwtRefreshExpiresIn = parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '604800', 10);
  const logLevel = process.env.LOG_LEVEL || 'info';
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@eha.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'changeme';

  // Validate required env vars
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  if (!jwtRefreshSecret) {
    throw new Error('JWT_REFRESH_SECRET environment variable is required');
  }

  return {
    env,
    port,
    host,
    databaseUrl,
    jwtSecret,
    jwtRefreshSecret,
    jwtExpiresIn,
    jwtRefreshExpiresIn,
    logLevel,
    corsOrigin,
    adminEmail,
    adminPassword,
  };
};

export const config = getConfig();
