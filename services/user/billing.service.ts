import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { CatalogRepository } from '../../repositories/user/catalog.repository';
import { BillingRepository } from '../../repositories/user/billing.repository';
import { DossiersRepository } from '../../repositories/user/dossiers.repository';
import { ReportsRepository } from '../../repositories/user/reports.repository';
import { RequestB2bOrderDto } from '../../user/dto/request-b2b-order.dto';
import { UserFileLogger } from './userFileLogger';

@Injectable()
export class BillingService {
  private readonly fileLogger: UserFileLogger;

  constructor(
    @Inject(CatalogRepository) private readonly catalogRepo: CatalogRepository,
    @Inject(BillingRepository) private readonly billingRepo: BillingRepository,
    @Inject(DossiersRepository) private readonly dossiersRepo: DossiersRepository,
    @Inject(ReportsRepository) private readonly reportsRepo: ReportsRepository,
    @Optional() @Inject(UserFileLogger) fileLogger?: UserFileLogger,
  ) {
    this.fileLogger = fileLogger ?? new UserFileLogger();
  }

  async getPlans() {
    try {
      const plans = await this.catalogRepo.findActivePlans();
      return plans.map((plan) => ({ ...plan, ...this.planEntitlements(plan.tier) }));
    } catch (err) {
      this.fileLogger.error('Eroare la citirea pachetelor în BillingService', err);
      throw new InternalServerErrorException('Nu s-au putut încărca pachetele.');
    }
  }

  private planEntitlements(tier: string) {
    const enterprise = tier === 'ENTERPRISE';
    return { has_unlimited_scans: enterprise, has_lab_discounts: enterprise };
  }

  async getAccountOverview(accountId: number) {
    try {
      const account = await this.billingRepo.findAccountById(accountId);
      if (!account) {
        this.fileLogger.warn('getAccountOverview: cont inexistent sau inactiv', {
          accountId,
        });
        throw new NotFoundException('Contul nu există sau este inactiv.');
      }

      const [dossiers, reports, orders] = await Promise.all([
        this.dossiersRepo.findDossiersByAccount(accountId),
        this.reportsRepo.findReportsByAccount(accountId),
        this.billingRepo.findOrdersByAccount(accountId),
      ]);

      return { account, dossiers, reports, orders };
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      this.fileLogger.error('Eroare la încărcarea sumarului contului', err);
      throw new InternalServerErrorException('Eroare la încărcarea datelor contului.');
    }
  }

  async requestB2bOrder(dto: RequestB2bOrderDto) {
    try {
      const account = await this.billingRepo.findAccountById(dto.accountId);
      if (!account || !(await bcrypt.compare(dto.password, account.password_hash))) {
        throw new UnauthorizedException('Parola contului nu a putut fi confirmată.');
      }

      const plan = await this.catalogRepo.findPlanByTier(
        dto.tier.trim().toUpperCase(),
      );
      if (!plan) {
        this.fileLogger.warn('requestB2bOrder: pachet invalid', {
          accountId: account.id,
          tier: dto.tier,
        });
        throw new BadRequestException('Pachetul selectat nu este valid.');
      }

      const invoiceName = dto.invoiceName?.trim() ?? '';
      if (dto.isCompany && !invoiceName) {
        throw new BadRequestException('Completează denumirea firmei.');
      }
      const company = dto.isCompany ? {
        name: invoiceName,
        vat: dto.invoiceVatNumber?.trim() || null,
        address: dto.billingAddress?.trim() || null,
        country: dto.country?.trim() || null,
      } : null;
      const tokens = plan.tier === 'STARTER' ? 0 : plan.tokens_included;
      if (!Number.isSafeInteger(tokens) || tokens < 0) {
        throw new BadRequestException('Pachetul are o configurație de tokeni invalidă. Contactează administratorul.');
      }
      const entitlements = this.planEntitlements(plan.tier);
      const activation = await this.billingRepo.activatePlan(account.id, dto.requestId, {
        tier: plan.tier,
        tokens,
        canExportPdf: plan.can_export_pdf,
        unlimitedScans: entitlements.has_unlimited_scans,
        labDiscounts: entitlements.has_lab_discounts,
      }, company);
      if (!activation) throw new NotFoundException('Contul nu mai este activ.');

      return { ...activation, message: `Pachetul ${activation.order.tier_bought} a fost activat în modul demo. Sold disponibil: ${activation.account.tokens_balance}.` };
    } catch (err) {
      if (
        err instanceof NotFoundException ||
        err instanceof BadRequestException ||
        err instanceof UnauthorizedException
      ) {
        throw err;
      }
      this.fileLogger.error('Eroare la crearea solicitării B2B', err);
      throw new InternalServerErrorException('Nu s-a putut procesa comanda B2B.');
    }
  }
}
