import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { CatalogRepository } from '../../repositories/user/catalog.repository';
import { BillingRepository } from '../../repositories/user/billing.repository';
import { DossiersRepository } from '../../repositories/user/dossiers.repository';
import { ReportsRepository } from '../../repositories/user/reports.repository';
import { RunAuditDto } from '../../user/dto/run-audit.dto';
import { UserFileLogger } from './userFileLogger';
import { UserMemoryCacheService } from './user-memory-cache.service';

const pdfParse = require('pdf-parse');

@Injectable()
export class ComplianceAuditService {
  private readonly logger = new Logger(ComplianceAuditService.name);
  private readonly fileLogger: UserFileLogger;

  constructor(
    @Inject(CatalogRepository) private readonly catalogRepo: CatalogRepository,
    @Inject(BillingRepository) private readonly billingRepo: BillingRepository,
    @Inject(DossiersRepository) private readonly dossiersRepo: DossiersRepository,
    @Inject(ReportsRepository) private readonly reportsRepo: ReportsRepository,
    @Optional()
    @Inject(UserMemoryCacheService)
    private readonly cacheService?: UserMemoryCacheService,
    @Optional() @Inject(UserFileLogger) fileLogger?: UserFileLogger,
  ) {
    this.fileLogger = fileLogger ?? new UserFileLogger();
  }

  async runAudit(dto: RunAuditDto, file?: Express.Multer.File) {
    try {
      const account = await this.billingRepo.findAccountById(dto.accountId);
      if (!account) {
        throw new NotFoundException('Contul nu a fost găsit.');
      }

      if (!account.has_unlimited_scans && account.tokens_balance <= 0) {
        throw new BadRequestException(
          'Nu ai tokeni disponibili. Alege un pachet sau trimite cerere B2B.',
        );
      }

      if (dto.dossierId) {
        const dossier = await this.dossiersRepo.findDossierForAccount(
          dto.dossierId,
          account.id,
        );
        if (!dossier) {
          throw new NotFoundException(
            'Dosarul selectat nu aparține acestui cont.',
          );
        }
      }

      const standards = await this.catalogRepo.findStandardsWithRules(
        dto.standardId,
      );
      const standard = standards[0];
      if (!standard) {
        throw new NotFoundException('Standardul nu este activ.');
      }

      let text = dto.textContent || '';
      let fileName = dto.textContent
        ? 'document-text.txt'
        : 'fisa-tehnica.pdf';

      if (file) {
        fileName = file.originalname || 'fisa-tehnica.pdf';
        const parsed = await pdfParse(file.buffer);
        text = `${text}\n${parsed.text || ''}`;
      }

      const normalized = text.toLowerCase();
      const rules = standard.compliance_rules || [];

      let totalWeight = 0;
      let earnedWeight = 0;
      const passedRules: Array<{ id: number; clause: string; title: string }> =
        [];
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
          keywords.some((kw) =>
            normalized.includes(String(kw).toLowerCase()),
          );

        if (matched) {
          earnedWeight += weight;
          passedRules.push({
            id: rule.id,
            clause: rule.clause_reference,
            title: rule.title,
          });
        } else {
          missingRules.push({
            id: rule.id,
            clause: rule.clause_reference,
            title: rule.title,
            recommendation: rule.recommendation,
          });
        }
      }

      const score =
        totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 100;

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

      this.cacheService?.remove(`reports:account:${account.id}`);

      const tier = (account.tier || 'STARTER').toUpperCase();
      const canExportPdf =
        Boolean(account.can_export_pdf) ||
        tier === 'BUSINESS_PRO' ||
        tier === 'ENTERPRISE';
      const labDiscountCode =
        tier === 'ENTERPRISE' ? 'EUCHECK-LAB-20' : null;

      this.logger.log(
        `Audit #${report.id} finalizat (scor ${score}%) pentru cont #${account.id}`,
      );
      this.fileLogger.info('Audit finalizat', {
        reportId: report.id,
        accountId: account.id,
        score,
      });

      return {
        report,
        evaluation: {
          tier,
          score,
          passedRules,
          missingRules:
            tier === 'STARTER'
              ? missingRules.map(({ recommendation, ...rest }) => rest)
              : missingRules,
          recommendationsIncluded: tier !== 'STARTER',
          canExportPdf,
          labDiscountCode,
        },
      };
    } catch (err) {
      if (
        err instanceof NotFoundException ||
        err instanceof BadRequestException
      ) {
        throw err;
      }
      this.fileLogger.error('Eroare la rularea auditului de conformitate', err);
      throw new InternalServerErrorException(
        'Nu s-a putut rula auditul de conformitate.',
      );
    }
  }

  async listReports(accountId: number) {
    try {
      const cacheKey = `reports:account:${accountId}`;
      const cached = this.cacheService?.get<any[]>(cacheKey);
      if (cached) {
        return cached;
      }

      const reports = await this.reportsRepo.findReportsByAccount(accountId);
      this.cacheService?.set(cacheKey, reports);
      return reports;
    } catch (err) {
      this.fileLogger.error('Eroare la listarea rapoartelor de audit', err);
      throw new InternalServerErrorException(
        'Nu s-au putut încărca rapoartele.',
      );
    }
  }

  async softDeleteReport(reportId: number, accountId: number) {
    try {
      const res = await this.reportsRepo.softDeleteReport(
        reportId,
        accountId,
      );
      if (res.count === 0) {
        throw new NotFoundException('Raportul nu a fost găsit.');
      }

      this.cacheService?.remove(`reports:account:${accountId}`);
      this.logger.log(
        `Soft delete raport #${reportId} (cont #${accountId})`,
      );
      this.fileLogger.info('Soft delete raport de audit', {
        reportId,
        accountId,
      });
      return { deleted: true, reportId };
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      this.fileLogger.error('Eroare la ștergerea logică a raportului', err);
      throw new InternalServerErrorException(
        'Nu s-a putut șterge raportul.',
      );
    }
  }
}