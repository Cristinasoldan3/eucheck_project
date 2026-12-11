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
  }) {
    return this.prisma.audit_reports.create({
      data: { ...data, is_deleted: false },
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