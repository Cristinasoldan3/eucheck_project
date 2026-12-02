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
import { RequestB2bOrderDto } from '../../user/dto/request-b2b-order.dto';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private readonly catalogRepo: CatalogRepository,
    private readonly billingRepo: BillingRepository,
    private readonly dossiersRepo: DossiersRepository,
    private readonly reportsRepo: ReportsRepository,
  ) {}

  async getPlans() {
    return this.catalogRepo.findActivePlans();
  }

  async getAccountOverview(accountId: number) {
    const account = await this.billingRepo.findAccountById(accountId);
    if (!account) {
      throw new NotFoundException('Contul nu există sau este inactiv.');
    }

    const [dossiers, reports, orders] = await Promise.all([
      this.dossiersRepo.findDossiersByAccount(accountId),
      this.reportsRepo.findReportsByAccount(accountId),
      this.billingRepo.findOrdersByAccount(accountId),
    ]);

    return { account, dossiers, reports, orders };
  }

  async requestB2bOrder(dto: RequestB2bOrderDto) {
    const account = await this.billingRepo.findAccountById(dto.accountId);
    if (!account) {
      throw new NotFoundException('Contul nu a fost găsit.');
    }

    const plan = await this.catalogRepo.findPlanByTier(dto.tier.trim().toUpperCase());
    if (!plan) {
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
    return {
      order,
      message: 'Solicitarea B2B a fost trimisă; administratorul va activa pachetul ulterior.',
    };
  }
}