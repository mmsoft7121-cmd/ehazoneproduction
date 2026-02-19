// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ============================================================================
// Authentication Types
// ============================================================================

export interface JwtPayload {
  sub: string;      // user id
  email: string;
  role: string;
  iat: number;
  exp: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface GatewayJwtPayload {
  sub: string; // gateway id
  type: 'gateway';
  iat: number;
  exp: number;
}

// ============================================================================
// API Request/Response Bodies
// ============================================================================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface DeviceRegisterRequest {
  publicKey: string;
  siteId: string;
  name?: string;
}

export interface DeviceConfigResponse {
  device: {
    id: string;
    vpnIp: string;
    publicKey: string;
  };
  gateway: {
    endpoint: string;
    listenPort: number;
    publicKey: string;
  };
  allowedIps: string[];
  dnsServers: string[];
  siteId: string;
}

export interface GatewayRegisterRequest {
  siteId: string;
  name: string;
  publicKey: string;
  endpoint: string;
  listenPort: number;
}

export interface GatewayConfigResponse {
  gateway: {
    id: string;
    publicKey: string;
    listenPort: number;
  };
  peers: Array<{
    deviceId: string;
    publicKey: string;
    vpnIp: string;
  }>;
  site: {
    vpnCidr: string;
  };
}

// ============================================================================
// Error Types
// ============================================================================

export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public code: string = 'INTERNAL_ERROR',
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'UnauthorizedError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
    this.name = 'ConflictError';
  }
}
