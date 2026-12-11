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
import { RequestB2bOrderDto } from '../../user/dto/request-b2b-order.dto';
import { UserFileLogger } from './userFileLogger';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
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
      return await this.catalogRepo.findActivePlans();
    } catch (err) {
      this.fileLogger.error('Eroare la citirea pachetelor în BillingService', err);
      throw new InternalServerErrorException('Nu s-au putut încărca pachetele.');
    }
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
      if (!account) {
        this.fileLogger.warn('requestB2bOrder: cont negăsit', {
          accountId: dto.accountId,
        });
        throw new NotFoundException('Contul nu a fost găsit.');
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

      await this.billingRepo.updateCompanyBilling(account.id, {
        company_name: dto.invoiceName.trim(),
        vat_number: dto.invoiceVatNumber.trim(),
        billing_address: dto.billingAddress?.trim(),
        country: dto.country?.trim(),
      });

      const order = await this.billingRepo.createB2bOrder({
        account_id: account.id,
        tier_bought: plan.tier,
        tokens_added: plan.tokens_included,
        amount_paid_eur: Number(plan.price_eur),
        invoice_name: dto.invoiceName.trim(),
        invoice_vat_number: dto.invoiceVatNumber.trim(),
      });

      this.logger.log(`Solicitare B2B #${order.id} creată pentru cont #${account.id}`);
      this.fileLogger.info('Solicitare B2B creată', {
        orderId: order.id,
        accountId: account.id,
        tier: plan.tier,
      });

      return {
        order,
        message:
          'Solicitarea B2B a fost trimisă; administratorul va activa pachetul ulterior.',
      };
    } catch (err) {
      if (
        err instanceof NotFoundException ||
        err instanceof BadRequestException
      ) {
        throw err;
      }
      this.fileLogger.error('Eroare la crearea solicitării B2B', err);
      throw new InternalServerErrorException('Nu s-a putut procesa comanda B2B.');
    }
  }
}