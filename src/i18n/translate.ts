/** Typed string lookup. Strings use {{name}} placeholders. */
import { en } from './en';
import { es } from './es';
import type { Dictionary, Language, TKey } from './types';

const DICTIONARIES: Record<Language, Dictionary> = { en, es };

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
