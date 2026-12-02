import { Injectable } from '@nestjs/common';
import { CatalogRepository } from '../../repositories/user/catalog.repository';

@Injectable()
export class GuidesService {
  constructor(private readonly catalogRepo: CatalogRepository) {}

  async getGuidesOverview() {
    const standards = await this.catalogRepo.findStandardsWithRules();
    return {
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
        recommendation: 'Adaugă secțiunea de evaluare a riscurilor în fișa tehnică.',
      },
    };
  }
}