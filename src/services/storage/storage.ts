import { createJSONStorage, type StateStorage } from 'zustand/middleware';

const PREFIX = 'vw:';

/** localStorage wrapper that never throws (private mode, quota, disabled storage). */
const safeLocal: StateStorage = {
  getItem: (name) => {
    try { return window.localStorage.getItem(PREFIX + name); } catch { return null; }
  },
  setItem: (name, value) => {
    try { window.localStorage.setItem(PREFIX + name, value); } catch { /* storage unavailable */ }
  },
  removeItem: (name) => {
    try { window.localStorage.removeItem(PREFIX + name); } catch { /* storage unavailable */ }
  },
};

export const persistStorage = createJSONStorage(() => safeLocal);

export const storage = {
  get<T>(key: string, fallback: T): T {
    const raw = safeLocal.getItem(key) as string | null;
    if (!raw) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  },
  set<T>(key: string, value: T) { safeLocal.setItem(key, JSON.stringify(value)); },
};
