import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Optional,
} from '@nestjs/common';
import { CatalogRepository } from '../../repositories/user/catalog.repository';
import { UserFileLogger } from './userFileLogger';
import { UserMemoryCacheService } from './user-memory-cache.service';

const GUIDES_OVERVIEW_CACHE_KEY = 'guides:overview';
const GUIDES_CACHE_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class GuidesService {
  private readonly fileLogger: UserFileLogger;

  constructor(
    @Inject(CatalogRepository) private readonly catalogRepo: CatalogRepository,
    @Optional()
    @Inject(UserMemoryCacheService)
    private readonly cacheService?: UserMemoryCacheService,
    @Optional() @Inject(UserFileLogger) fileLogger?: UserFileLogger,
  ) {
    this.fileLogger = fileLogger ?? new UserFileLogger();
  }

  async getGuidesOverview() {
    try {
      const cached = this.cacheService?.get<any>(GUIDES_OVERVIEW_CACHE_KEY);
      if (cached) {
        return cached;
      }

      const standards = await this.catalogRepo.findStandardsWithRules();
      const overview = {
        standards,
        checklist: [
          'Declarație UE de conformitate (CE) semnată și datată',
          'Analiza riscurilor și măsurile de protecție aplicate',
          'Conformitatea materialelor și componentelor (ex. RoHS)',
          'Instrucțiuni de utilizare și etichetare în limba cerută',
        ],
        sampleReport: {
          fileName: 'fisa-tehnica-exemplu.pdf',
          score: 75,
          passedRules: ['Cerință CE de bază', 'Verificare materiale RoHS'],
          missingRules: ['Evaluarea riscurilor reziduale'],
          recommendation:
            'Adaugă secțiunea de evaluare a riscurilor în fișa tehnică.',
        },
      };

      this.cacheService?.set(
        GUIDES_OVERVIEW_CACHE_KEY,
        overview,
        GUIDES_CACHE_TTL_MS,
      );
      return overview;
    } catch (err) {
      this.fileLogger.error('Eroare la încărcarea ghidurilor și standardelor', err);
      throw new InternalServerErrorException(
        'Nu s-au putut încărca ghidurile și standardele.',
      );
    }
  }

  invalidateGuidesCache() {
    this.cacheService?.remove(GUIDES_OVERVIEW_CACHE_KEY);
    this.fileLogger.info('Cache ghiduri și standarde invalidat');
  }
}