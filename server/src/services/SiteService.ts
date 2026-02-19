import { PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../types.js';

export class SiteService {
  constructor(private prisma: PrismaClient) {}

  async createSite(input: {
    name: string;
    vpnCidr: string;
    description?: string;
    dnsServers?: string[];
  }) {
    const existing = await this.prisma.site.findUnique({ where: { name: input.name } });
    if (existing) {
      throw new ConflictError(`Site with name ${input.name} already exists`);
    }

    return this.prisma.site.create({
      data: {
        name: input.name,
        vpnCidr: input.vpnCidr,
        description: input.description,
        dnsServers: input.dnsServers || [],
      },
    });
  }

  async listSites() {
    return this.prisma.site.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            devices: true,
            gateways: true,
            resources: true,
            policies: true,
          },
        },
      },
    });
  }

  async getSite(siteId: string) {
    const site = await this.prisma.site.findUnique({
      where: { id: siteId },
      include: {
        _count: {
          select: {
            devices: true,
            gateways: true,
            resources: true,
            policies: true,
          },
        },
      },
    });
    if (!site) {
      throw new NotFoundError('Site');
    }
    return site;
  }

  async updateSite(
    siteId: string,
    input: { name?: string; vpnCidr?: string; description?: string; dnsServers?: string[] },
  ) {
    await this.getSite(siteId);
    return this.prisma.site.update({
      where: { id: siteId },
      data: {
        name: input.name,
        vpnCidr: input.vpnCidr,
        description: input.description,
        dnsServers: input.dnsServers,
      },
    });
  }

  async deleteSite(siteId: string) {
    await this.getSite(siteId);
    await this.prisma.site.delete({ where: { id: siteId } });
    return { id: siteId, deleted: true };
  }
}
