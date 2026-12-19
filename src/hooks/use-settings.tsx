import { useSQLiteContext } from 'expo-sqlite';
import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useState } from 'react';

import { loadSettings, saveSetting, type Settings } from '@/storage/settings';

type SettingsContextValue = {
  settings: Settings;
  update: <K extends keyof Settings>(key: K, value: Settings[K]) => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** Loads settings once; renders nothing until they are ready, then calls `onReady`. */
export function SettingsProvider({ children, onReady }: { children: ReactNode; onReady?: () => void }) {
  const db = useSQLiteContext();
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    let alive = true;
    loadSettings(db).then((s) => alive && setSettings(s));
    return () => {
      alive = false;
    };
  }, [db]);

  useEffect(() => {
    if (settings) onReady?.();
  }, [settings, onReady]);

  const update = useCallback<SettingsContextValue['update']>(
    async (key, value) => {
      setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
      await saveSetting(db, key, value);
    },
    [db],
  );

  const value = useMemo(() => (settings ? { settings, update } : null), [settings, update]);
  if (!value) return null;
  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings(): SettingsContextValue {
  const ctx = use(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
