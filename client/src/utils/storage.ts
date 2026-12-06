const PREFIX = 'app:';

const keyWithPrefix = (key: string) => `${PREFIX}${key}`;

export const storage = {
  get<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(keyWithPrefix(key));
      if (raw == null) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(keyWithPrefix(key), JSON.stringify(value));
    } catch {
      // quota exceeded or unavailable — swallow
    }
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(keyWithPrefix(key));
    } catch {
      // swallow
    }
  },

  clearAll(): void {
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));
      for (const k of keys) localStorage.removeItem(k);
    } catch {
      // swallow
    }
  },
};

export default storage;