import { z } from 'zod';

// ============================================================================
// Authentication Validation
// ============================================================================

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// ============================================================================
// Device Validation
// ============================================================================

export const DeviceRegisterSchema = z.object({
  publicKey: z.string().min(1, 'Public key is required'),
  siteId: z.string().min(1, 'Site ID is required'),
  name: z.string().optional(),
});

// ============================================================================
// Gateway Validation
// ============================================================================

export const GatewayRegisterSchema = z.object({
  siteId: z.string().min(1, 'Site ID is required'),
  name: z.string().min(1, 'Gateway name is required'),
  publicKey: z.string().min(1, 'Public key is required'),
  endpoint: z.string().min(1, 'Endpoint is required'),
  listenPort: z.number().int().min(1).max(65535),
});

export const GatewayHeartbeatSchema = z.object({
  status: z.enum(['ONLINE', 'OFFLINE', 'DEGRADED']).optional(),
});

// ============================================================================
// Pagination Validation
// ============================================================================

export const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

// ============================================================================
// Helper to validate and parse request data
// ============================================================================

export const validate = <T>(schema: z.ZodSchema<T>, data: unknown): T => {
  const result = schema.safeParse(data);

  if (!result.success) {
    const messages = result.error.errors
      .map((err) => `${err.path.join('.')}: ${err.message}`)
      .join('; ');
    throw new Error(`Validation failed: ${messages}`);
  }

  return result.data;
};
