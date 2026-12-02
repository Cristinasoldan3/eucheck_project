import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DossiersRepository } from '../../repositories/user/dossiers.repository';
import { BillingRepository } from '../../repositories/user/billing.repository';
import { CreateDossierDto } from '../../user/dto/create-dossier.dto';
import { AddComponentDto } from '../../user/dto/add-component.dto';

@Injectable()
export class DossiersService {
  private readonly logger = new Logger(DossiersService.name);

  constructor(
    private readonly dossiersRepo: DossiersRepository,
    private readonly billingRepo: BillingRepository,
  ) {}

  async createDossier(dto: CreateDossierDto) {
    const account = await this.billingRepo.findAccountById(dto.accountId);
    if (!account) {
      throw new NotFoundException('Contul nu a fost găsit.');
    }

    return this.dossiersRepo.createDossier({
      account_id: dto.accountId,
      title: dto.title.trim(),
      internal_reference: dto.internalReference?.trim() || null,
    });
  }

  async listDossiers(accountId: number) {
    return this.dossiersRepo.findDossiersByAccount(accountId);
  }

  async softDeleteDossier(dossierId: number, accountId: number) {
    const res = await this.dossiersRepo.softDeleteDossier(dossierId, accountId);
    if (res.count === 0) {
      throw new NotFoundException('Dosarul nu a fost găsit.');
    }
    this.logger.log(`Soft delete dosar #${dossierId} (cont #${accountId})`);
    return { deleted: true, dossierId };
  }

  async addComponent(dossierId: number, dto: AddComponentDto) {
    const dossier = await this.dossiersRepo.findDossierForAccount(dossierId, dto.accountId);
    if (!dossier) {
      throw new NotFoundException('Dosarul nu aparține acestui cont.');
    }

    return this.dossiersRepo.addComponent({
      dossier_id: dossierId,
      component_name: dto.componentName.trim(),
      has_ce_mark: Boolean(dto.hasCeMark),
      is_rohs_compliant: Boolean(dto.isRohsCompliant),
    });
  }

  async softDeleteComponent(dossierId: number, componentId: number, accountId: number) {
    const dossier = await this.dossiersRepo.findDossierForAccount(dossierId, accountId);
    if (!dossier) {
      throw new NotFoundException('Dosarul nu aparține acestui cont.');
    }

    const res = await this.dossiersRepo.softDeleteComponent(componentId, dossierId);
    if (res.count === 0) {
      throw new NotFoundException('Componenta nu a fost găsită.');
    }
    this.logger.log(`Soft delete componentă #${componentId} din dosarul #${dossierId}`);
    return { deleted: true, componentId };
  }
}