import { PrismaClient } from '@prisma/client';
import { NotFoundError, ConflictError } from '../types.js';
import { logger } from '../logger.js';
import { configEvents } from '../realtime/configEvents.js';

export class GatewayService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Register a new gateway for a site
   */
  async registerGateway(
    siteId: string,
    name: string,
    publicKey: string,
    endpoint: string,
    listenPort: number,
  ) {
    // Verify site exists
    const site = await this.prisma.site.findUnique({
      where: { id: siteId },
    });

    if (!site) {
      throw new NotFoundError('Site');
    }

    // Check if gateway with this public key already exists
    const existing = await this.prisma.gateway.findUnique({
      where: { publicKey },
    });

    if (existing) {
      throw new ConflictError('Gateway with this public key already exists');
    }

    // Only allow one gateway per site (simplified; can be extended)
    const existingGateway = await this.prisma.gateway.findFirst({
      where: { siteId },
    });

    if (existingGateway) {
      // Update existing gateway instead of creating new one
      return this.updateGateway(existingGateway.id, {
        name,
        publicKey,
        endpoint,
        listenPort,
      });
    }

    const gateway = await this.prisma.gateway.create({
      data: {
        siteId,
        name,
        publicKey,
        endpoint,
        listenPort,
        status: 'OFFLINE',
        lastHeartbeatAt: new Date(),
      },
    });

    logger.info({ siteId, gatewayId: gateway.id, name }, 'Gateway registered');
    configEvents.publish({
      gatewayId: gateway.id,
      siteId: gateway.siteId,
      reason: 'gateway_registered',
      at: new Date().toISOString(),
    });

    return {
      id: gateway.id,
      siteId: gateway.siteId,
      name: gateway.name,
      publicKey: gateway.publicKey,
      endpoint: gateway.endpoint,
      listenPort: gateway.listenPort,
    };
  }

  /**
   * Update gateway (used when re-registering)
   */
  private async updateGateway(gatewayId: string, updates: any) {
    const gateway = await this.prisma.gateway.update({
      where: { id: gatewayId },
      data: {
        ...updates,
        lastHeartbeatAt: new Date(),
      },
    });

    logger.info({ gatewayId }, 'Gateway updated');
    configEvents.publish({
      gatewayId: gateway.id,
      siteId: gateway.siteId,
      reason: 'gateway_updated',
      at: new Date().toISOString(),
    });

    return {
      id: gateway.id,
      siteId: gateway.siteId,
      name: gateway.name,
      publicKey: gateway.publicKey,
      endpoint: gateway.endpoint,
      listenPort: gateway.listenPort,
    };
  }

  /**
   * Get gateway configuration (for gateway process)
   * Returns all connected devices and their AllowedIPs
   */
  async getGatewayConfig(gatewayId: string) {
    const gateway = await this.prisma.gateway.findUnique({
      where: { id: gatewayId },
      include: { site: true },
    });

    if (!gateway) {
      throw new NotFoundError('Gateway');
    }

    // Get all active devices for this gateway's site
    const devices = await this.prisma.device.findMany({
      where: {
        siteId: gateway.siteId,
        status: 'ACTIVE',
      },
      include: { user: true },
    });

    // Build peer configuration
    const peers = devices.map((device) => ({
      deviceId: device.id,
      publicKey: device.publicKey,
      vpnIp: device.vpnIp,
    }));

    return {
      gateway: {
        id: gateway.id,
        publicKey: gateway.publicKey,
        listenPort: gateway.listenPort,
      },
      peers,
      site: {
        vpnCidr: gateway.site.vpnCidr,
      },
    };
  }

  /**
   * Update gateway heartbeat
   */
  async updateHeartbeat(gatewayId: string, status: 'ONLINE' | 'OFFLINE' | 'DEGRADED' = 'ONLINE') {
    const gateway = await this.prisma.gateway.update({
      where: { id: gatewayId },
      data: {
        lastHeartbeatAt: new Date(),
        status,
      },
    });

    logger.debug({ gatewayId, status }, 'Gateway heartbeat updated');
    configEvents.publish({
      gatewayId: gateway.id,
      siteId: gateway.siteId,
      reason: 'gateway_heartbeat',
      at: new Date().toISOString(),
    });

    return gateway;
  }

  /**
   * Get gateway by ID
   */
  async getGatewayById(gatewayId: string) {
    const gateway = await this.prisma.gateway.findUnique({
      where: { id: gatewayId },
    });

    if (!gateway) {
      throw new NotFoundError('Gateway');
    }

    return gateway;
  }

  /**
   * List gateways for a site
   */
  async listGatewaysForSite(siteId: string) {
    return this.prisma.gateway.findMany({
      where: { siteId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * List all gateways
   */
  async listAllGateways(page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;

    const [gateways, total] = await Promise.all([
      this.prisma.gateway.findMany({
        skip,
        take: pageSize,
        include: { site: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.gateway.count(),
    ]);

    return {
      items: gateways,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }
}
