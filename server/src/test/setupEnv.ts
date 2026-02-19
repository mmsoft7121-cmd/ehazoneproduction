import path from 'path';
import dotenv from 'dotenv';

process.env.NODE_ENV = 'test';

const cwd = process.cwd();
dotenv.config({ path: path.join(cwd, '.env.test'), override: false });
dotenv.config({ path: path.join(cwd, '.env.local'), override: false });
dotenv.config({ path: path.join(cwd, '.env'), override: false });

process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://ehazone:ehazone@127.0.0.1:5432/ehazone_test?schema=public';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';
process.env.GATEWAY_API_TOKEN = process.env.GATEWAY_API_TOKEN || 'test-gateway-token';
process.env.GATEWAY_JWT_SECRET = process.env.GATEWAY_JWT_SECRET || 'test-gateway-jwt-secret';
process.env.BOOTSTRAP_TOKEN = process.env.BOOTSTRAP_TOKEN || 'test-bootstrap-token';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';
