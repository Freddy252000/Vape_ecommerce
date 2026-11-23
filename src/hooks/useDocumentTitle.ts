import { useEffect } from 'react';
import { useSettingsStore } from '@/store/settingsStore';

export function useDocumentTitle(title: string) {
  const name = useSettingsStore((s) => s.settings.storeName);
  const tagline = useSettingsStore((s) => s.settings.tagline);
  useEffect(() => {
    document.title = title ? `${title} | ${name}` : tagline ? `${name}: ${tagline}` : name;
  }, [title, name, tagline]);
}
