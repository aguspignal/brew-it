/**
 * Minimal typed i18n. The language follows the phone (Spanish if the phone is in any
 * Spanish locale, English otherwise). Strings use {{name}} placeholders.
 */
import { useLocales } from 'expo-localization';
import { useCallback, useMemo } from 'react';

import { en } from './en';
import { es } from './es';
import type { Dictionary, Language, TKey } from './types';

export type { Language, TKey } from './types';

const DICTIONARIES: Record<Language, Dictionary> = { en, es };

export function languageFromTag(languageCode: string | null | undefined): Language {
  return languageCode?.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export type TParams = Record<string, string | number>;

export function translate(lang: Language, key: TKey, params?: TParams): string {
  const value = key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], DICTIONARIES[lang]);
  const text = typeof value === 'string' ? value : key;
  if (!params) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** First three letters of a weekday name, capitalized: "miércoles" → "Mié", "Thursday" → "Thu". */
export function weekdayAbbreviation(weekday: string, locale?: string): string {
  const three = [...weekday.replace(/[^\p{L}]/gu, '')].slice(0, 3).join('');
  return three.charAt(0).toLocaleUpperCase(locale) + three.slice(1);
}

export function useI18n() {
  const [primary] = useLocales();
  const lang = languageFromTag(primary?.languageCode);
  /** BCP 47 tag for Intl formatting, e.g. "es-AR". */
  const locale = primary?.languageTag ?? lang;

  const t = useCallback((key: TKey, params?: TParams) => translate(lang, key, params), [lang]);

  const formatTime = useCallback(
    (ms: number) => new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
    [locale],
  );

  const formatDate = useCallback(
    (ms: number) => new Date(ms).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' }),
    [locale],
  );

  /** Weekday as its first three letters, e.g. "Mon" or "Mié" (bar chart labels). */
  const formatWeekday = useCallback(
    (ms: number) => weekdayAbbreviation(new Date(ms).toLocaleDateString(locale, { weekday: 'long' }), locale),
    [locale],
  );

  return useMemo(
    () => ({ lang, locale, t, formatTime, formatDate, formatWeekday }),
    [lang, locale, t, formatTime, formatDate, formatWeekday],
  );
}
