import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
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

  async decrementToken(accountId: number) {
    return this.prisma.accounts.update({
      where: { id: accountId },
      data: { tokens_balance: { decrement: 1 } },
    });
  }

  async activatePlan(
    accountId: number,
    requestId: string,
    plan: { tier: string; tokens: number; canExportPdf: boolean; unlimitedScans: boolean; labDiscounts: boolean },
    company: { name: string; vat: string | null; address: string | null; country: string | null } | null,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const accounts = await transaction.$queryRaw<{ id: number }[]>`
        SELECT id FROM accounts
        WHERE id = ${accountId} AND is_active = TRUE AND is_deleted = FALSE
        FOR UPDATE
      `;
      if (accounts.length === 0) return null;

      const where = { id: accountId };
      const select = {
        id: true, email: true, full_name: true, tier: true, tokens_balance: true,
        has_unlimited_scans: true, can_export_pdf: true, has_lab_discounts: true,
        is_company: true, company_name: true, vat_number: true, billing_address: true, country: true,
      } satisfies Prisma.accountsSelect;
      const checkoutSessionId = `demo:${requestId}`;
      const previous = await transaction.orders.findFirst({
        where: { account_id: accountId, checkout_session_id: checkoutSessionId },
      });
      if (previous) {
        const account = await transaction.accounts.findUniqueOrThrow({ where, select });
        return { order: previous, account };
      }

      const account = await transaction.accounts.update({
        where,
        select,
        data: {
          tier: plan.tier,
          tokens_balance: { increment: plan.tokens },
          can_export_pdf: plan.canExportPdf,
          has_unlimited_scans: plan.unlimitedScans,
          has_lab_discounts: plan.labDiscounts,
          is_company: Boolean(company),
          ...(company && {
            company_name: company.name,
            vat_number: company.vat,
            billing_address: company.address,
            country: company.country,
          }),
        },
      });
      const order = await transaction.orders.create({
        data: {
          account_id: accountId,
          checkout_session_id: checkoutSessionId,
          tier_bought: plan.tier,
          tokens_added: plan.tokens,
          amount_paid_eur: 0,
          invoice_name: company?.name ?? null,
          invoice_vat_number: company?.vat ?? null,
          status: 'COMPLETED',
        },
      });
      return { order, account };
    });
  }

  async findOrdersByAccount(accountId: number) {
    return this.prisma.orders.findMany({
      where: { account_id: accountId, is_deleted: false },
      orderBy: { created_at: 'desc' },
    });
  }
}
