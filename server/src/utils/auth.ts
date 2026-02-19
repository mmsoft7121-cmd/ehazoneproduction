import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import { config } from '../config.js';
import { JwtPayload, AuthTokens, GatewayJwtPayload } from '../types.js';

// ============================================================================
// PASSWORD HASHING
// ============================================================================

export const password = {
  async hash(plaintext: string): Promise<string> {
    return bcryptjs.hash(plaintext, 12);
  },

  async compare(plaintext: string, hash: string): Promise<boolean> {
    return bcryptjs.compare(plaintext, hash);
  },
};

// ============================================================================
// JWT TOKENS
// ============================================================================

export const tokens = {
  generateAccessToken(userId: string, email: string, role: string): string {
    const payload: JwtPayload = {
      sub: userId,
      email,
      role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + config.jwtExpiresIn,
    };

    return jwt.sign(payload, config.jwtSecret);
  },

  generateRefreshToken(userId: string): string {
    const payload = {
      sub: userId,
      type: 'refresh',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + config.jwtRefreshExpiresIn,
    };

    return jwt.sign(payload, config.jwtRefreshSecret);
  },

  generateTokenPair(userId: string, email: string, role: string): AuthTokens {
    const accessToken = this.generateAccessToken(userId, email, role);
    const refreshToken = this.generateRefreshToken(userId);

    return {
      accessToken,
      refreshToken,
      expiresIn: config.jwtExpiresIn,
    };
  },

  verifyAccessToken(token: string): JwtPayload {
    return jwt.verify(token, config.jwtSecret) as JwtPayload;
  },

  verifyRefreshToken(token: string): any {
    return jwt.verify(token, config.jwtRefreshSecret);
  },

  generateGatewayToken(gatewayId: string): string {
    const payload: GatewayJwtPayload = {
      sub: gatewayId,
      type: 'gateway',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + config.jwtRefreshExpiresIn,
    };

    return jwt.sign(payload, config.gatewayJwtSecret);
  },

  verifyGatewayToken(token: string): GatewayJwtPayload {
    return jwt.verify(token, config.gatewayJwtSecret) as GatewayJwtPayload;
  },
};
