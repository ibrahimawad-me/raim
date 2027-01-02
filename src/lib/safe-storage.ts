/**
 * Crash-safe localStorage wrapper for Raim.
 * Wraps every browser storage and JSON operation in try/catch and guards
 * against SSR (`typeof window === "undefined"`), private-mode quota errors,
 * and corrupted JSON values.
 */

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export const safeStorage = {
  isAvailable(): boolean {
    return getLocalStorage() !== null;
  },

  getItem(key: string): string | null {
    const store = getLocalStorage();
    if (!store) return null;
    try {
      return store.getItem(key);
    } catch {
      return null;
    }
  },

  setItem(key: string, value: string): boolean {
    const store = getLocalStorage();
    if (!store) return false;
    try {
      store.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },

  removeItem(key: string): boolean {
    const store = getLocalStorage();
    if (!store) return false;
    try {
      store.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },

  getJson<T>(key: string, fallback: T): T {
    const raw = safeStorage.getItem(key);
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  setJson(key: string, value: unknown): boolean {
    try {
      return safeStorage.setItem(key, JSON.stringify(value));
    } catch {
      return false;
    }
  },

  clearKeys(keys: readonly string[]): void {
    const store = getLocalStorage();
    if (!store) return;
    for (const key of keys) {
      try {
        store.removeItem(key);
      } catch {
        // Ignore storage removal errors gracefully.
      }
    }
  },
};
