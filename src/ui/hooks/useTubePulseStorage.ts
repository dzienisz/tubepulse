import { useEffect, useState } from 'react';
import { createEmptyStorage, loadStorage, STORAGE_KEY } from '../../shared/storage';
import type { StorageSchema } from '../../shared/types';

export function useTubePulseStorage(): {
  data: StorageSchema;
  loading: boolean;
} {
  const [data, setData] = useState<StorageSchema>(() => createEmptyStorage());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    loadStorage()
      .then((loaded) => {
        if (mounted) {
          setData(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue as StorageSchema | undefined;
      if (next && mounted) {
        setData(next);
      }
    };

    chrome.storage.onChanged.addListener(listener);
    return () => {
      mounted = false;
      chrome.storage.onChanged.removeListener(listener);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', data.settings.accentTheme);
  }, [data.settings.accentTheme]);

  return { data, loading };
}
