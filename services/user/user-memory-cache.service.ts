import { Injectable } from '@nestjs/common';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class UserMemoryCacheService {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly stats = {
    hits: 0,
    misses: 0,
    invalidations: 0,
    dossiersCreatedEvents: 0,
  };

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      this.stats.misses += 1;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.misses += 1;
      return null;
    }

    this.stats.hits += 1;
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs = 60_000): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  remove(key: string): void {
    this.store.delete(key);
    this.stats.invalidations += 1;
  }

  removeByPrefix(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        this.stats.invalidations += 1;
      }
    }
  }

  recordDossierCreated(): void {
    this.stats.dossiersCreatedEvents += 1;
  }

  getStats() {
    return {
      ...this.stats,
      activeKeys: this.store.size,
    };
  }
}