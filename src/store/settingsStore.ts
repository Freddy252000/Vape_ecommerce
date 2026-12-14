import { create } from 'zustand';
import { api } from '@/services/api/client';
import { DEFAULT_SETTINGS } from '@/constants/store';
import type { StoreSettings } from '@/types';

/** Store name, logo and contact details from admin Settings. The last copy is cached so a renamed store doesn't flash the old name on load. */
const CACHE = 'store-settings';
const cached = (): StoreSettings => {
  try { const s = localStorage.getItem(CACHE); return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS; } catch { return DEFAULT_SETTINGS; }
};

interface SettingsState {
  settings: StoreSettings;
  load: () => Promise<void>;
  replace: (s: StoreSettings) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: cached(),
  load: async () => {
    try {
      const { settings } = await api.get<{ settings: StoreSettings }>('/settings');
      if (settings && typeof settings.storeName === 'string') useSettingsStore.getState().replace(settings);
    } catch { /* keep the cached or default details */ }
  },
  replace: (settings) => {
    set({ settings });
    try { localStorage.setItem(CACHE, JSON.stringify(settings)); } catch { /* private mode */ }
  },
}));

export const useStoreSettings = () => useSettingsStore((s) => s.settings);
export const useStoreName = () => useSettingsStore((s) => s.settings.storeName);

/** Swaps the default name in static copy (FAQ, policies) for the store name from Settings. */
export function useBrandText() {
  const name = useStoreName();
  return (t: string) => (name === DEFAULT_SETTINGS.storeName ? t : t.split(DEFAULT_SETTINGS.storeName).join(name));
}
