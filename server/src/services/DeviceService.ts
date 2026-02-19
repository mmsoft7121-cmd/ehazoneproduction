import { PrismaClient } from '@prisma/client';
import { NotFoundError, ConflictError, UnauthorizedError, AppError } from '../types.js';
import { ipUtils } from '../utils/wireguard.js';
import { logger } from '../logger.js';
import { configEvents } from '../realtime/configEvents.js';

export class DeviceService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Register a new device for a user
   */
  async registerDevice(userId: string, siteId: string, publicKey: string, name?: string) {
    // Verify site exists
    const site = await this.prisma.site.findUnique({
      where: { id: siteId },
    });

    if (!site) {
      throw new NotFoundError('Site');
    }

    // Check if device with this public key already exists
    const existing = await this.prisma.device.findUnique({
      where: { publicKey },
    });

    if (existing) {
      throw new ConflictError('Device with this public key already exists');
    }

    // Allocate next IP from site's VPN CIDR
    const vpnIp = await this.allocateIpForSite(siteId);

    const device = await this.prisma.device.create({
      data: {
        userId,
        siteId,
        name: name || `device-${Date.now()}`,
        publicKey,
        vpnIp,
        status: 'ACTIVE',
      },
      include: { site: true },
    });

    logger.info({ userId, siteId, deviceId: device.id }, 'Device registered');
    configEvents.publish({
      siteId: device.siteId,
      reason: 'device_registered',
      at: new Date().toISOString(),
    });

    return {
      id: device.id,
      vpnIp: device.vpnIp,
      publicKey: device.publicKey,
      siteId: device.siteId,
    };
  }

  /**
   * Get device configuration (for client)
   * Returns what the device needs to connect: gateway info, allowed IPs, etc.
   */
  async getDeviceConfig(deviceId: string, userId: string) {
    const device = await this.prisma.device.findUnique({
      where: { id: deviceId },
      include: { site: true, gateway: true },
    });

    if (!device) {
      throw new NotFoundError('Device');
    }

    // Verify ownership
    if (device.userId !== userId) {
      throw new UnauthorizedError('You do not have access to this device');
    }

    // Get gateway for the site
    let gateway = device.gateway;
    if (!gateway) {
      gateway = await this.prisma.gateway.findFirst({
        where: { siteId: device.siteId, status: 'ONLINE' },
      });

      if (!gateway) {
        throw new AppError('No gateway available for this site', 503, 'SERVICE_UNAVAILABLE');
      }
    }

    // Get allowed resources based on policies
    const allowedResources = await this.getAllowedResourcesForDevice(device);
    const allowedIps = allowedResources.map((r) => r.address);

    return {
      device: {
        id: device.id,
        vpnIp: device.vpnIp,
        publicKey: device.publicKey,
      },
      gateway: {
        endpoint: gateway.endpoint,
        listenPort: gateway.listenPort,
        publicKey: gateway.publicKey,
      },
      allowedIps,
      dnsServers: device.site.dnsServers || [],
      siteId: device.siteId,
    };
  }

  /**
   * Get all allowed resources for a device based on policies
   */
  async getAllowedResourcesForDevice(device: any) {
    // Get user's email (used in policies)
    const user = await this.prisma.user.findUnique({
      where: { id: device.userId },
    });

    if (!user) {
      return [];
    }

    // Find policies that apply to this user at this site.
    // Policies are evaluated deterministically by priority and creation time.
    const policies = await this.prisma.policy.findMany({
      where: {
        siteId: device.siteId,
        userEmails: {
          hasSome: [user.email],
        },
        enabled: true,
      },
      include: {
        resources: true,
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });

    const denied = new Set<string>();
    const allowed = new Map<string, any>();

    for (const policy of policies) {
      for (const resource of policy.resources) {
        if (policy.effect === 'DENY') {
          denied.add(resource.id);
          allowed.delete(resource.id);
          continue;
        }

        if (!denied.has(resource.id)) {
          allowed.set(resource.id, resource);
        }
      }
    }

    return Array.from(allowed.values());
  }

  /**
   * List devices for a user
   */
  async listDevicesForUser(userId: string) {
    return this.prisma.device.findMany({
      where: { userId },
      include: { site: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Revoke a device
   */
  async revokeDevice(deviceId: string, userId: string) {
    const device = await this.prisma.device.findUnique({
      where: { id: deviceId },
    });

    if (!device) {
      throw new NotFoundError('Device');
    }

    if (device.userId !== userId) {
      throw new UnauthorizedError('You do not have access to this device');
    }

    const updated = await this.prisma.device.update({
      where: { id: deviceId },
      data: { status: 'REVOKED' },
    });

    logger.info({ deviceId, userId }, 'Device revoked');
    configEvents.publish({
      siteId: device.siteId,
      reason: 'device_revoked',
      at: new Date().toISOString(),
    });

    return updated;
  }

  /**
   * Allocate next available IP for a site
   */
  private async allocateIpForSite(siteId: string): Promise<string> {
    const site = await this.prisma.site.findUnique({
      where: { id: siteId },
    });

    if (!site) {
      throw new NotFoundError('Site');
    }

    // Count existing devices to determine index
    const deviceCount = await this.prisma.device.count({
      where: { siteId },
    });

    // Allocate IP (skip .0 and .1 as they're reserved)
    const vpnIp = ipUtils.allocateNextIp(site.vpnCidr, deviceCount + 2);

    return vpnIp;
  }

  /**
   * Update device last seen timestamp
   */
  async updateLastSeen(deviceId: string) {
    return this.prisma.device.update({
      where: { id: deviceId },
      data: { lastSeenAt: new Date() },
    });
  }
}
