import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CatalogRepository } from '../../repositories/user/catalog.repository';
import { BillingRepository } from '../../repositories/user/billing.repository';
import { DossiersRepository } from '../../repositories/user/dossiers.repository';
import { ReportsRepository } from '../../repositories/user/reports.repository';
import { RunAuditDto } from '../../user/dto/run-audit.dto';

const pdfParse = require('pdf-parse');

@Injectable()
export class ComplianceAuditService {
  private readonly logger = new Logger(ComplianceAuditService.name);

  constructor(
    private readonly catalogRepo: CatalogRepository,
    private readonly billingRepo: BillingRepository,
    private readonly dossiersRepo: DossiersRepository,
    private readonly reportsRepo: ReportsRepository,
  ) {}

  async runAudit(dto: RunAuditDto, file?: Express.Multer.File) {
    const account = await this.billingRepo.findAccountById(dto.accountId);
    if (!account) {
      throw new NotFoundException('Contul nu a fost găsit.');
    }

    if (!account.has_unlimited_scans && account.tokens_balance <= 0) {
      throw new BadRequestException('Nu ai tokeni disponibili. Alege un pachet sau trimite cerere B2B.');
    }

    if (dto.dossierId) {
      const dossier = await this.dossiersRepo.findDossierForAccount(dto.dossierId, account.id);
      if (!dossier) {
        throw new NotFoundException('Dosarul selectat nu aparține acestui cont.');
      }
    }

    const standards = await this.catalogRepo.findStandardsWithRules(dto.standardId);
    const standard = standards[0];
    if (!standard) {
      throw new NotFoundException('Standardul nu este activ.');
    }

    let text = dto.textContent || '';
    let fileName = dto.textContent ? 'document-text.txt' : 'fisa-tehnica.pdf';

    if (file) {
      fileName = file.originalname || 'fisa-tehnica.pdf';
      const parsed = await pdfParse(file.buffer);
      text = `${text}\n${parsed.text || ''}`;
    }

    const normalized = text.toLowerCase();
    const rules = standard.compliance_rules || [];

    let totalWeight = 0;
    let earnedWeight = 0;
    const passedRules: Array<{ id: number; clause: string; title: string }> = [];
    const missingRules: Array<{
      id: number;
      clause: string;
      title: string;
      recommendation: string | null;
    }> = [];

    for (const rule of rules) {
      const weight = rule.weight > 0 ? rule.weight : 1;
      totalWeight += weight;

      const keywords = Array.isArray(rule.keywords) ? rule.keywords : [];
      const matched =
        keywords.length > 0 &&
        keywords.some((kw) => normalized.includes(String(kw).toLowerCase()));

      if (matched) {
        earnedWeight += weight;
        passedRules.push({ id: rule.id, clause: rule.clause_reference, title: rule.title });
      } else {
        missingRules.push({
          id: rule.id,
          clause: rule.clause_reference,
          title: rule.title,
          recommendation: rule.recommendation,
        });
      }
    }

    const score = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 100;

    if (!account.has_unlimited_scans) {
      await this.billingRepo.decrementToken(account.id);
    }

    const report = await this.reportsRepo.createReport({
      account_id: account.id,
      dossier_id: dto.dossierId ?? null,
      standard_id: standard.id,
      file_name: fileName,
      score,
      passed_rules: passedRules,
      missing_rules: missingRules,
    });

    const tier = (account.tier || 'STARTER').toUpperCase();
    const canExportPdf =
      Boolean(account.can_export_pdf) || tier === 'BUSINESS_PRO' || tier === 'ENTERPRISE';
    const labDiscountCode = tier === 'ENTERPRISE' ? 'EUCHECK-LAB-20' : null;

    this.logger.log(`Audit #${report.id} finalizat (scor ${score}%) pentru cont #${account.id}`);

    return {
      report,
      evaluation: {
        tier,
        score,
        passedRules,
        missingRules:
          tier === 'STARTER' ? missingRules.map(({ recommendation, ...rest }) => rest) : missingRules,
        recommendationsIncluded: tier !== 'STARTER',
        canExportPdf,
        labDiscountCode,
      },
    };
  }

  async listReports(accountId: number) {
    return this.reportsRepo.findReportsByAccount(accountId);
  }

  async softDeleteReport(reportId: number, accountId: number) {
    const res = await this.reportsRepo.softDeleteReport(reportId, accountId);
    if (res.count === 0) {
      throw new NotFoundException('Raportul nu a fost găsit.');
    }
    this.logger.log(`Soft delete raport #${reportId} (cont #${accountId})`);
    return { deleted: true, reportId };
  }
}