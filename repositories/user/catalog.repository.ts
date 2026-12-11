import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../user/prisma.service';

@Injectable()
export class CatalogRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async findStandardsWithRules(standardId?: number) {
    return this.prisma.standards.findMany({
      where: {
        is_active: true,
        is_deleted: false,
        ...(standardId ? { id: standardId } : {}),
      },
      include: {
        compliance_rules: {
          where: { is_active: true, is_deleted: false },
          orderBy: { id: 'asc' },
        },
      },
      orderBy: { id: 'asc' },
    });
  }

  async findActivePlans() {
    return this.prisma.subscription_plans_config.findMany({
      where: { is_active: true, is_deleted: false },
      orderBy: { id: 'asc' },
    });
  }

  async findPlanByTier(tier: string) {
    return this.prisma.subscription_plans_config.findFirst({
      where: { tier, is_active: true, is_deleted: false },
    });
  }
}