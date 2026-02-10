import { PrismaClient } from '@prisma/client';
import { NotFoundError, ConflictError } from '../types.js';
import { ipUtils, wireguardUtils } from '../utils/wireguard.js';
import { logger } from '../logger.js';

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
      throw new Error('Unauthorized');
    }

    // Get gateway for the site
    let gateway = device.gateway;
    if (!gateway) {
      gateway = await this.prisma.gateway.findFirst({
        where: { siteId: device.siteId, status: 'ONLINE' },
      });

      if (!gateway) {
        throw new Error('No gateway available for this site');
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

    // Find policies that apply to this user at this site
    const policies = await this.prisma.policy.findMany({
      where: {
        siteId: device.siteId,
        userEmails: {
          hasSome: [user.email],
        },
        enabled: true,
        effect: 'ALLOW',
      },
      include: {
        resources: true,
      },
    });

    // Collect all allowed resources
    const resources = new Map<string, any>();
    policies.forEach((policy) => {
      policy.resources.forEach((resource) => {
        resources.set(resource.id, resource);
      });
    });

    return Array.from(resources.values());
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
      throw new Error('Unauthorized');
    }

    const updated = await this.prisma.device.update({
      where: { id: deviceId },
      data: { status: 'REVOKED' },
    });

    logger.info({ deviceId, userId }, 'Device revoked');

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
