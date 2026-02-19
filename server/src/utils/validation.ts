import { z } from 'zod';
import { ValidationError } from '../types.js';

const wireGuardPublicKeySchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9+/]{43}=$/, 'Public key must be a valid WireGuard base64 key');

const endpointSchema = z
  .string()
  .trim()
  .refine((value) => {
    try {
      const parsed = new URL(`udp://${value}`);
      const port = Number(parsed.port);
      return (
        Boolean(parsed.hostname) &&
        Number.isInteger(port) &&
        port >= 1 &&
        port <= 65535
      );
    } catch {
      return false;
    }
  }, 'Endpoint must be host:port');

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

export const OidcExchangeSchema = z.object({
  provider: z.string().min(1, 'Provider is required'),
  id_token: z.string().min(1, 'id_token is required'),
});

export const BootstrapAdminSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name is required'),
  password: z.string().min(12, 'Password must be at least 12 characters'),
});

// ============================================================================
// Device Validation
// ============================================================================

export const DeviceRegisterSchema = z.object({
  publicKey: wireGuardPublicKeySchema,
  siteId: z.string().min(1, 'Site ID is required'),
  name: z.string().optional(),
});

// ============================================================================
// Gateway Validation
// ============================================================================

export const GatewayRegisterSchema = z.object({
  siteId: z.string().min(1, 'Site ID is required'),
  name: z.string().min(1, 'Gateway name is required'),
  publicKey: wireGuardPublicKeySchema,
  endpoint: endpointSchema,
  listenPort: z.number().int().min(1).max(65535),
});

export const GatewayHeartbeatSchema = z.object({
  status: z.enum(['ONLINE', 'OFFLINE', 'DEGRADED']).optional(),
});

// ============================================================================
// Site Validation
// ============================================================================

export const SiteCreateSchema = z.object({
  name: z.string().min(2, 'Site name is required'),
  vpnCidr: z.string().regex(/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/, 'vpnCidr must be valid CIDR'),
  description: z.string().optional(),
  dnsServers: z.array(z.string().min(1)).optional(),
});

export const SiteUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  vpnCidr: z.string().regex(/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/).optional(),
  description: z.string().optional(),
  dnsServers: z.array(z.string().min(1)).optional(),
});

// ============================================================================
// Resource Validation
// ============================================================================

export const ResourceCreateSchema = z.object({
  siteId: z.string().min(1, 'siteId is required'),
  name: z.string().min(2, 'Resource name is required'),
  address: z.string().min(1, 'address is required'),
  description: z.string().optional(),
  resourceType: z.string().optional(),
});

export const ResourceUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  address: z.string().min(1).optional(),
  description: z.string().optional(),
  resourceType: z.string().optional(),
});

// ============================================================================
// Policy Validation
// ============================================================================

export const PolicyCreateSchema = z.object({
  siteId: z.string().min(1, 'siteId is required'),
  name: z.string().min(2, 'Policy name is required'),
  description: z.string().optional(),
  effect: z.enum(['ALLOW', 'DENY']).optional(),
  userEmails: z.array(z.string().email()).min(1, 'at least one user email is required'),
  resourceIds: z.array(z.string().min(1)).min(1, 'at least one resource id is required'),
  priority: z.number().int().min(1).max(10000).optional(),
  enabled: z.boolean().optional(),
});

export const PolicyUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  effect: z.enum(['ALLOW', 'DENY']).optional(),
  userEmails: z.array(z.string().email()).optional(),
  resourceIds: z.array(z.string().min(1)).optional(),
  priority: z.number().int().min(1).max(10000).optional(),
  enabled: z.boolean().optional(),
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
    throw new ValidationError(`Validation failed: ${messages}`);
  }

  return result.data;
};
