import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { DossiersRepository } from '../../repositories/user/dossiers.repository';
import { BillingRepository } from '../../repositories/user/billing.repository';
import { CreateDossierDto } from '../../user/dto/create-dossier.dto';
import { AddComponentDto } from '../../user/dto/add-component.dto';
import { UserFileLogger } from './userFileLogger';
import { UserEventsService } from './user-events.service';
import { UserMemoryCacheService } from './user-memory-cache.service';

@Injectable()
export class DossiersService {
  private readonly logger = new Logger(DossiersService.name);
  private readonly fileLogger: UserFileLogger;

  constructor(
    @Inject(DossiersRepository) private readonly dossiersRepo: DossiersRepository,
    @Inject(BillingRepository) private readonly billingRepo: BillingRepository,
    @Optional()
    @Inject(UserEventsService)
    private readonly eventsService?: UserEventsService,
    @Optional()
    @Inject(UserMemoryCacheService)
    private readonly cacheService?: UserMemoryCacheService,
    @Optional() @Inject(UserFileLogger) fileLogger?: UserFileLogger,
  ) {
    this.fileLogger = fileLogger ?? new UserFileLogger();
  }

  async createDossier(dto: CreateDossierDto) {
    try {
      const account = await this.billingRepo.findAccountById(dto.accountId);
      if (!account) {
        throw new NotFoundException('Contul nu a fost găsit.');
      }

      const created = await this.dossiersRepo.createDossier({
        account_id: dto.accountId,
        title: dto.title.trim(),
        internal_reference: dto.internalReference?.trim() || null,
      });

      this.eventsService?.emitDossierCreated({
        dossierId: created.id,
        accountId: dto.accountId,
        title: created.title,
        createdAt: new Date().toISOString(),
      });

      this.logger.log(`Dosar #${created.id} creat pentru cont #${dto.accountId}`);
      return created;
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      this.fileLogger.error('Eroare la crearea dosarului', err);
      throw new InternalServerErrorException('Nu s-a putut crea dosarul.');
    }
  }

  async listDossiers(accountId: number) {
    try {
      const cacheKey = `dossiers:account:${accountId}`;
      const cached = this.cacheService?.get<any[]>(cacheKey);
      if (cached) {
        return cached;
      }

      const dossiers = await this.dossiersRepo.findDossiersByAccount(accountId);
      this.cacheService?.set(cacheKey, dossiers);
      return dossiers;
    } catch (err) {
      this.fileLogger.error('Eroare la listarea dosarelor', err);
      throw new InternalServerErrorException('Nu s-au putut încărca dosarele.');
    }
  }

  async softDeleteDossier(dossierId: number, accountId: number) {
    try {
      const res = await this.dossiersRepo.softDeleteDossier(dossierId, accountId);
      if (res.count === 0) {
        throw new NotFoundException('Dosarul nu a fost găsit.');
      }

      this.cacheService?.remove(`dossiers:account:${accountId}`);
      this.logger.log(`Soft delete dosar #${dossierId} (cont #${accountId})`);
      this.fileLogger.info('Soft delete dosar', { dossierId, accountId });
      return { deleted: true, dossierId };
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      this.fileLogger.error('Eroare la ștergerea logică a dosarului', err);
      throw new InternalServerErrorException('Nu s-a putut șterge dosarul.');
    }
  }

  async addComponent(dossierId: number, dto: AddComponentDto) {
    try {
      const dossier = await this.dossiersRepo.findDossierForAccount(
        dossierId,
        dto.accountId,
      );
      if (!dossier) {
        throw new NotFoundException('Dosarul nu aparține acestui cont.');
      }

      const component = await this.dossiersRepo.addComponent({
        dossier_id: dossierId,
        component_name: dto.componentName.trim(),
        has_ce_mark: Boolean(dto.hasCeMark),
        is_rohs_compliant: Boolean(dto.isRohsCompliant),
      });

      this.cacheService?.remove(`dossiers:account:${dto.accountId}`);
      this.fileLogger.info('Componentă adăugată la dosar', {
        dossierId,
        componentId: component.id,
      });
      return component;
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      this.fileLogger.error('Eroare la adăugarea componentei', err);
      throw new InternalServerErrorException('Nu s-a putut adăuga componenta.');
    }
  }

  async softDeleteComponent(
    dossierId: number,
    componentId: number,
    accountId: number,
  ) {
    try {
      const dossier = await this.dossiersRepo.findDossierForAccount(
        dossierId,
        accountId,
      );
      if (!dossier) {
        throw new NotFoundException('Dosarul nu aparține acestui cont.');
      }

      const res = await this.dossiersRepo.softDeleteComponent(
        componentId,
        dossierId,
      );
      if (res.count === 0) {
        throw new NotFoundException('Componenta nu a fost găsită.');
      }

      this.cacheService?.remove(`dossiers:account:${accountId}`);
      this.logger.log(
        `Soft delete componentă #${componentId} din dosarul #${dossierId}`,
      );
      this.fileLogger.info('Soft delete componentă', {
        dossierId,
        componentId,
        accountId,
      });
      return { deleted: true, componentId };
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err;
      }
      this.fileLogger.error('Eroare la ștergerea logică a componentei', err);
      throw new InternalServerErrorException('Nu s-a putut șterge componenta.');
    }
  }
}