import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'node:events';

export interface DossierCreatedPayload {
  dossierId: number;
  accountId: number;
  title: string;
  createdAt: string;
}

export const USER_EVENTS = {
  DOSSIER_CREATED: 'dossier.created',
} as const;

@Injectable()
export class UserEventsService {
  private readonly emitter = new EventEmitter();

  emitDossierCreated(payload: DossierCreatedPayload): void {
    this.emitter.emit(USER_EVENTS.DOSSIER_CREATED, payload);
  }

  onDossierCreated(handler: (payload: DossierCreatedPayload) => void): void {
    this.emitter.on(USER_EVENTS.DOSSIER_CREATED, handler);
  }
}