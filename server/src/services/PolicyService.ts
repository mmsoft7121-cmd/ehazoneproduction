import { PrismaClient, PolicyEffect } from '@prisma/client';
import { NotFoundError } from '../types.js';
import { configEvents } from '../realtime/configEvents.js';

export class PolicyService {
  constructor(private prisma: PrismaClient) {}

  private async assertSite(siteId: string) {
    const site = await this.prisma.site.findUnique({ where: { id: siteId } });
    if (!site) {
      throw new NotFoundError('Site');
    }
  }

  private async assertResourcesInSite(siteId: string, resourceIds: string[]) {
    const count = await this.prisma.resource.count({
      where: {
        siteId,
        id: { in: resourceIds },
      },
    });
    if (count !== resourceIds.length) {
      throw new NotFoundError('One or more resources');
    }
  }

  async createPolicy(input: {
    siteId: string;
    name: string;
    description?: string;
    effect?: PolicyEffect;
    userEmails: string[];
    resourceIds: string[];
    priority?: number;
    enabled?: boolean;
  }) {
    await this.assertSite(input.siteId);
    await this.assertResourcesInSite(input.siteId, input.resourceIds);

    const policy = await this.prisma.policy.create({
      data: {
        siteId: input.siteId,
        name: input.name,
        description: input.description,
        effect: input.effect || 'ALLOW',
        userEmails: input.userEmails,
        resourceIds: input.resourceIds,
        priority: input.priority ?? 100,
        enabled: input.enabled ?? true,
        resources: {
          connect: input.resourceIds.map((id) => ({ id })),
        },
      },
      include: { resources: true, site: true },
    });

    configEvents.publish({
      siteId: policy.siteId,
      reason: 'policy_created',
      at: new Date().toISOString(),
    });
    return policy;
  }

  async listPolicies(siteId?: string) {
    return this.prisma.policy.findMany({
      where: siteId ? { siteId } : undefined,
      include: { resources: true, site: true },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async getPolicy(policyId: string) {
    const policy = await this.prisma.policy.findUnique({
      where: { id: policyId },
      include: { resources: true, site: true },
    });
    if (!policy) {
      throw new NotFoundError('Policy');
    }
    return policy;
  }

  async updatePolicy(
    policyId: string,
    input: {
      name?: string;
      description?: string;
      effect?: PolicyEffect;
      userEmails?: string[];
      resourceIds?: string[];
      priority?: number;
      enabled?: boolean;
    },
  ) {
    const existing = await this.getPolicy(policyId);
    if (input.resourceIds) {
      await this.assertResourcesInSite(existing.siteId, input.resourceIds);
    }

    const policy = await this.prisma.policy.update({
      where: { id: policyId },
      data: {
        name: input.name,
        description: input.description,
        effect: input.effect,
        userEmails: input.userEmails,
        resourceIds: input.resourceIds,
        priority: input.priority,
        enabled: input.enabled,
        resources: input.resourceIds
          ? {
              set: input.resourceIds.map((id) => ({ id })),
            }
          : undefined,
      },
      include: { resources: true, site: true },
    });

    configEvents.publish({
      siteId: policy.siteId,
      reason: 'policy_updated',
      at: new Date().toISOString(),
    });
    return policy;
  }

  async deletePolicy(policyId: string) {
    const policy = await this.getPolicy(policyId);
    await this.prisma.policy.delete({ where: { id: policyId } });
    configEvents.publish({
      siteId: policy.siteId,
      reason: 'policy_deleted',
      at: new Date().toISOString(),
    });
    return { id: policyId, deleted: true };
  }
}
