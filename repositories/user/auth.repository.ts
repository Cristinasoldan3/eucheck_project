import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../user/prisma.service';

@Injectable()
export class AuthRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async findActiveAccountByEmail(email: string) {
    return this.prisma.accounts.findFirst({
      where: {
        email: email.trim().toLowerCase(),
        is_deleted: false,
      },
    });
  }

  async createUserAccount(data: {
    email: string;
    password_hash: string;
    full_name?: string | null;
  }) {
    return this.prisma.accounts.create({
      data: {
        email: data.email.trim().toLowerCase(),
        password_hash: data.password_hash,
        full_name: data.full_name?.trim() || null,
        tier: 'STARTER',
        tokens_balance: 1,
        can_export_pdf: false,
        has_unlimited_scans: false,
        has_lab_discounts: false,
        is_admin: false,
        is_active: true,
        is_deleted: false,
      },
    });
  }
}