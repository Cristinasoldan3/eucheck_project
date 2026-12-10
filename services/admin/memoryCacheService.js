class MemoryCacheService {
    constructor(defaultTtlSeconds = 300) {
        this.defaultTtlMs = defaultTtlSeconds * 1000;
        this.store = new Map();
    }

    get(key) {
        if (!this.isSet(key)) {
            return null;
        }
        return this.store.get(key).value;
    }

    set(key, value, ttlSeconds = null) {
        if (value === undefined || value === null) {
            return;
        }
        const ttlMs = typeof ttlSeconds === 'number' && ttlSeconds > 0
            ? ttlSeconds * 1000
            : this.defaultTtlMs;

        this.store.set(key, {
            value,
            expiresAt: Date.now() + ttlMs
        });
    }

    isSet(key) {
        const entry = this.store.get(key);
        if (!entry) {
            return false;
        }
        if (Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return false;
        }
        return true;
    }

    remove(key) {
        this.store.delete(key);
    }

    removeByPattern(prefix) {
        for (const key of this.store.keys()) {
            if (key.startsWith(prefix)) {
                this.store.delete(key);
            }
        }
    }

    clear() {
        this.store.clear();
    }
}

module.exports = MemoryCacheService;