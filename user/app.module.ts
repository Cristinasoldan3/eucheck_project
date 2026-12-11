import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { CatalogRepository } from '../repositories/user/catalog.repository';
import { BillingRepository } from '../repositories/user/billing.repository';
import { DossiersRepository } from '../repositories/user/dossiers.repository';
import { ReportsRepository } from '../repositories/user/reports.repository';
import { AuthRepository } from '../repositories/user/auth.repository';
import { GuidesService } from '../services/user/guides.service';
import { BillingService } from '../services/user/billing.service';
import { DossiersService } from '../services/user/dossiers.service';
import { ComplianceAuditService } from '../services/user/compliance-audit.service';
import { AuthService } from '../services/user/auth.service';
import { UserFileLogger } from '../services/user/userFileLogger';

import { GuidesController } from '../controllers/user/guides.controller';
import { BillingController } from '../controllers/user/billing.controller';
import { DossiersController } from '../controllers/user/dossiers.controller';
import { AuthController } from '../controllers/user/auth.controller';

@Module({
  controllers: [
  
    GuidesController,
    BillingController,
    DossiersController,
    AuthController,
  ],
  providers: [
    PrismaService,
    UserFileLogger,
    CatalogRepository,
    BillingRepository,
    DossiersRepository,
    ReportsRepository,
    AuthRepository,
    GuidesService,
    BillingService,
    DossiersService,
    ComplianceAuditService,
    AuthService,
  ],
})
export class AppModule {}