import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../user/prisma.service';

@Injectable()
export class DossiersRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
  ) {}

  async createDossier(data: {
    account_id: number;
    title: string;
    internal_reference?: string | null;
  }) {
    return this.prisma.technical_dossiers.create({
      data: { ...data, is_deleted: false },
    });
  }

  async findDossiersByAccount(accountId: number) {
    return this.prisma.technical_dossiers.findMany({
      where: { account_id: accountId, is_deleted: false },
      include: {
        dossier_components: {
          where: { is_deleted: false },
          orderBy: { id: 'asc' },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  async findDossierForAccount(dossierId: number, accountId: number) {
    return this.prisma.technical_dossiers.findFirst({
      where: { id: dossierId, account_id: accountId, is_deleted: false },
    });
  }

  async softDeleteDossier(id: number, accountId: number) {
    return this.prisma.technical_dossiers.updateMany({
      where: { id, account_id: accountId, is_deleted: false },
      data: { is_deleted: true },
    });
  }

  async addComponent(data: {
    dossier_id: number;
    component_name: string;
    has_ce_mark: boolean;
    is_rohs_compliant: boolean;
  }) {
    return this.prisma.dossier_components.create({
      data: { ...data, is_deleted: false },
    });
  }

  async softDeleteComponent(componentId: number, dossierId: number) {
    return this.prisma.dossier_components.updateMany({
      where: { id: componentId, dossier_id: dossierId, is_deleted: false },
      data: { is_deleted: true },
    });
  }
}