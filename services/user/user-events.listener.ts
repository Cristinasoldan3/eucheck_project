import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  DossierCreatedPayload,
  USER_EVENTS,
  UserEventsService,
} from './user-events.service';
import { UserFileLogger } from './userFileLogger';
import { UserMemoryCacheService } from './user-memory-cache.service';

@Injectable()
export class UserEventsListener implements OnModuleInit {
  private readonly fileLogger: UserFileLogger;

  constructor(
    @Inject(UserEventsService) private readonly eventsService: UserEventsService,
    @Inject(UserMemoryCacheService)
    private readonly cacheService: UserMemoryCacheService,
    @Inject(UserFileLogger) fileLogger?: UserFileLogger,
  ) {
    this.fileLogger = fileLogger ?? new UserFileLogger();
  }

  onModuleInit(): void {
    this.eventsService.onDossierCreated((payload) => {
      this.handleDossierCreatedLog(payload);
      this.handleDossierCreatedCacheAndStats(payload);
    });
  }

  // Handler 1: Jurnalizare în fișier
  private handleDossierCreatedLog(payload: DossierCreatedPayload): void {
    this.fileLogger.info(
      `[Event ${USER_EVENTS.DOSSIER_CREATED}] Dosar nou creat`,
      payload,
    );
  }

  // Handler 2: Invalidare cache + actualizare statistici în memorie
  private handleDossierCreatedCacheAndStats(payload: DossierCreatedPayload): void {
    this.cacheService.remove(`dossiers:account:${payload.accountId}`);
    this.cacheService.recordDossierCreated();
  }
}