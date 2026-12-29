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
import { PDFParse } from 'pdf-parse';

const STANDARD_AUDIT_TOKEN_COST = 1;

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

  async listAuditStandards() {
    const standards = await this.catalogRepo.findStandardsWithRules();
    return standards.map(({ id, code, title, compliance_rules }) => ({
      id,
      code,
      title,
      activeRuleCount: compliance_rules.length,
    }));
  }

  async runAudit(dto: RunAuditDto, file?: Express.Multer.File) {
    try {
      const account = await this.billingRepo.findAccountById(dto.accountId);
      if (!account) {
        throw new NotFoundException('Contul nu a fost găsit.');
      }

      const tokenCost = account.has_unlimited_scans ? 0 : STANDARD_AUDIT_TOKEN_COST;
      if (tokenCost > 0 && account.tokens_balance < tokenCost) {
        throw new BadRequestException(
          'Nu ai suficienți tokeni pentru audit. Consultă pagina Pachete.',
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
        const parser = new PDFParse({ data: file.buffer });
        try {
          const parsed = await parser.getText();
          text = `${text}\n${parsed.text}`;
        } catch {
          throw new BadRequestException('Fișierul PDF nu a putut fi citit.');
        } finally {
          await parser.destroy();
        }
      }

      const normalized = text.trim().toLowerCase();
      if (!normalized) {
        throw new BadRequestException('Documentul trebuie să conțină text selectabil.');
      }
      const rules = standard.compliance_rules || [];
      if (rules.length === 0) {
        throw new BadRequestException('Standardul selectat nu are reguli active.');
      }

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

      const saved = await this.reportsRepo.createReport({
        account_id: account.id,
        dossier_id: dto.dossierId ?? null,
        standard_id: standard.id,
        file_name: fileName,
        score,
        passed_rules: passedRules,
        missing_rules: missingRules,
      }, tokenCost);
      if (!saved) {
        throw new BadRequestException('Soldul sau pachetul s-a schimbat. Verifică datele contului și reîncearcă.');
      }
      const { report, tokensBalance } = saved;

      this.cacheService?.remove(`reports:account:${account.id}`);

      const tier = (account.tier || 'STARTER').toUpperCase();
      const recommendationsIncluded = tier === 'BUSINESS_PRO' || tier === 'ENTERPRISE';
      const canExportPdf = recommendationsIncluded && account.can_export_pdf;
      const labDiscountCode =
        tier === 'ENTERPRISE' && account.has_lab_discounts ? 'EUCHECK-LAB-20' : null;

      this.logger.log(
        `Audit #${report.id} finalizat (scor ${score}%) pentru cont #${account.id}`,
      );
      this.fileLogger.info('Audit finalizat', {
        reportId: report.id,
        accountId: account.id,
        score,
      });

      return {
        report: { id: report.id, file_name: report.file_name },
        tokenCost,
        tokensBalance,
        evaluation: {
          tier,
          score,
          passedRules,
          missingRules: recommendationsIncluded
            ? missingRules
            : missingRules.map(({ id, clause, title }) => ({ id, clause, title })),
          recommendationsIncluded,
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
