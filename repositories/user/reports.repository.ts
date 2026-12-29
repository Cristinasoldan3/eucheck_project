import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../user/prisma.service';

@Injectable()
export class ReportsRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async createReport(data: {
    account_id: number;
    dossier_id?: number | null;
    standard_id: number;
    file_name: string;
    score: number;
    passed_rules: any;
    missing_rules: any;
  }, tokenCost: number) {
    return this.prisma.$transaction(async (transaction) => {
      const accountFilter = {
        id: data.account_id,
        is_active: true,
        is_deleted: false,
        has_unlimited_scans: tokenCost === 0,
      };
      if (tokenCost > 0) {
        const charged = await transaction.accounts.updateMany({
          where: { ...accountFilter, tokens_balance: { gte: tokenCost } },
          data: { tokens_balance: { decrement: tokenCost } },
        });
        if (charged.count === 0) return null;
      }

      const account = await transaction.accounts.findFirst({
        where: accountFilter,
        select: { tokens_balance: true },
      });
      if (!account) return null;

      const report = await transaction.audit_reports.create({
        data: { ...data, is_deleted: false },
      });
      return { report, tokensBalance: account.tokens_balance };
    });
  }

  async findReportsByAccount(accountId: number) {
    return this.prisma.audit_reports.findMany({
      where: { account_id: accountId, is_deleted: false },
      include: { standards: true, technical_dossiers: true },
      orderBy: { created_at: 'desc' },
    });
  }

  async softDeleteReport(id: number, accountId: number) {
    return this.prisma.audit_reports.updateMany({
      where: { id, account_id: accountId, is_deleted: false },
      data: { is_deleted: true },
    });
  }
}
