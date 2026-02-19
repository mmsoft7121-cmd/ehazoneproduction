import dotenv from 'dotenv';

dotenv.config();

interface Config {
  env: string;
  port: number;
  host: string;
  databaseUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  gatewayApiToken: string;
  gatewayJwtSecret: string;
  bootstrapToken: string;
  jwtExpiresIn: number;
  jwtRefreshExpiresIn: number;
  logLevel: string;
  corsOrigin: string;
}

const getConfig = (): Config => {
  const env = process.env.NODE_ENV || 'development';
  const port = parseInt(process.env.PORT || '4000', 10);
  const host = process.env.HOST || '0.0.0.0';
  const databaseUrl = process.env.DATABASE_URL;
  const jwtSecret = process.env.JWT_SECRET;
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;
  const gatewayApiToken =
    process.env.GATEWAY_API_TOKEN || (env === 'production' ? undefined : 'dev-gateway-token');
  const gatewayJwtSecret =
    process.env.GATEWAY_JWT_SECRET || (env === 'production' ? undefined : 'dev-gateway-jwt-secret');
  const bootstrapToken =
    process.env.BOOTSTRAP_TOKEN || (env === 'production' ? undefined : 'dev-bootstrap-token');
  const jwtExpiresIn = parseInt(process.env.JWT_EXPIRES_IN || '3600', 10);
  const jwtRefreshExpiresIn = parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '604800', 10);
  const logLevel = process.env.LOG_LEVEL || 'info';
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';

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

  if (!gatewayApiToken) {
    throw new Error('GATEWAY_API_TOKEN environment variable is required');
  }
  if (!bootstrapToken) {
    throw new Error('BOOTSTRAP_TOKEN environment variable is required');
  }
  if (!gatewayJwtSecret) {
    throw new Error('GATEWAY_JWT_SECRET environment variable is required');
  }

  if (env === 'production') {
    if (databaseUrl.startsWith('file:')) {
      throw new Error('Production requires a PostgreSQL DATABASE_URL');
    }

    if (corsOrigin.includes('localhost')) {
      throw new Error('CORS_ORIGIN must not use localhost in production');
    }
  }

  return {
    env,
    port,
    host,
    databaseUrl,
    jwtSecret,
    jwtRefreshSecret,
    gatewayApiToken,
    gatewayJwtSecret,
    bootstrapToken,
    jwtExpiresIn,
    jwtRefreshExpiresIn,
    logLevel,
    corsOrigin,
  };
};

export const config = getConfig();
