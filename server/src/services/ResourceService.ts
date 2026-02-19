import { PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../types.js';

export class ResourceService {
  constructor(private prisma: PrismaClient) {}

  private async assertSite(siteId: string) {
    const site = await this.prisma.site.findUnique({ where: { id: siteId } });
    if (!site) {
      throw new NotFoundError('Site');
    }
  }

  async createResource(input: {
    siteId: string;
    name: string;
    address: string;
    description?: string;
    resourceType?: string;
  }) {
    await this.assertSite(input.siteId);

    const existing = await this.prisma.resource.findFirst({
      where: { siteId: input.siteId, name: input.name },
    });
    if (existing) {
      throw new ConflictError(`Resource with name ${input.name} already exists in site`);
    }

    return this.prisma.resource.create({
      data: {
        siteId: input.siteId,
        name: input.name,
        address: input.address,
        description: input.description,
        resourceType: input.resourceType || 'network',
      },
    });
  }

  async listResources(siteId?: string) {
    return this.prisma.resource.findMany({
      where: siteId ? { siteId } : undefined,
      include: { site: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getResource(resourceId: string) {
    const resource = await this.prisma.resource.findUnique({
      where: { id: resourceId },
      include: { site: true },
    });
    if (!resource) {
      throw new NotFoundError('Resource');
    }
    return resource;
  }

  async updateResource(
    resourceId: string,
    input: { name?: string; address?: string; description?: string; resourceType?: string },
  ) {
    await this.getResource(resourceId);
    return this.prisma.resource.update({
      where: { id: resourceId },
      data: {
        name: input.name,
        address: input.address,
        description: input.description,
        resourceType: input.resourceType,
      },
    });
  }

  async deleteResource(resourceId: string) {
    await this.getResource(resourceId);
    await this.prisma.resource.delete({ where: { id: resourceId } });
    return { id: resourceId, deleted: true };
  }
}
