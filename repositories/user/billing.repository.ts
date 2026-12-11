import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../user/prisma.service';

@Injectable()
export class BillingRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async findAccountById(id: number) {
    return this.prisma.accounts.findFirst({
      where: { id, is_active: true, is_deleted: false },
    });
  }

  async updateCompanyBilling(
    accountId: number,
    data: {
      company_name: string;
      vat_number: string;
      billing_address?: string;
      country?: string;
    },
  ) {
    return this.prisma.accounts.update({
      where: { id: accountId },
      data: {
        is_company: true,
        company_name: data.company_name,
        vat_number: data.vat_number,
        ...(data.billing_address !== undefined
          ? { billing_address: data.billing_address }
          : {}),
        ...(data.country !== undefined ? { country: data.country } : {}),
      },
    });
  }

  async decrementToken(accountId: number) {
    return this.prisma.accounts.update({
      where: { id: accountId },
      data: { tokens_balance: { decrement: 1 } },
    });
  }

  async createB2bOrder(data: {
    account_id: number;
    tier_bought: string;
    tokens_added: number;
    amount_paid_eur: number;
    invoice_name: string;
    invoice_vat_number: string;
  }) {
    return this.prisma.orders.create({
      data: {
        ...data,
        status: 'PENDING_ADMIN_ACTIVATION',
        is_deleted: false,
      },
    });
  }

  async findOrdersByAccount(accountId: number) {
    return this.prisma.orders.findMany({
      where: { account_id: accountId, is_deleted: false },
      orderBy: { created_at: 'desc' },
    });
  }
}