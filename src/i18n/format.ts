/**
 * Language, time and date formatting from the user's settings, with "system" following the phone.
 * Pure functions; `useI18n` wires them to the settings and the phone's locale.
 */
import type { Language } from './types';

export type LanguageSetting = 'system' | Language;
export type TimeFormat = 'system' | 'h24' | 'h12';
export type DateFormat = 'system' | 'dayFirst' | 'monthFirst';
export type DateOrder = Exclude<DateFormat, 'system'>;

export const LANGUAGE_SETTINGS: readonly LanguageSetting[] = ['system', 'en', 'es'];
export const TIME_FORMATS: readonly TimeFormat[] = ['system', 'h24', 'h12'];
export const DATE_FORMATS: readonly DateFormat[] = ['system', 'dayFirst', 'monthFirst'];

/** Spanish if the phone is in any Spanish locale, English otherwise. */
export function languageFromTag(languageCode: string | null | undefined): Language {
  return languageCode?.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function resolveLanguage(setting: LanguageSetting, phoneLanguageCode: string | null | undefined): Language {
  return setting === 'system' ? languageFromTag(phoneLanguageCode) : setting;
}

/**
 * BCP 47 tag for Intl formatting: the phone's tag when it is in the app's language,
 * else the app's language with the phone's region (e.g. "es-US"), else the language alone.
 */
export function resolveLocale(
  lang: Language,
  phoneTag: string | null | undefined,
  phoneRegion: string | null | undefined,
): string {
  if (phoneTag?.split('-')[0].toLowerCase() === lang) return phoneTag;
  return phoneRegion ? `${lang}-${phoneRegion}` : lang;
}

/** Whether `locale` writes 13:00 as "13" by default (used when the phone does not say). */
export function localeUses24Hour(locale: string): boolean {
  return new Date(2000, 0, 1, 13).toLocaleTimeString(locale, { hour: 'numeric' }).includes('13');
}

export function resolveIs24Hour(setting: TimeFormat, phoneUses24Hour: boolean | null | undefined, locale: string) {
  if (setting === 'h24') return true;
  if (setting === 'h12') return false;
  return phoneUses24Hour ?? localeUses24Hour(locale);
}

/** Whether `locale` puts the day before the month, e.g. "31 Jan" rather than "Jan 31". */
export function localeDateOrder(locale: string): DateOrder {
  const sample = new Date(2000, 0, 31).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  return /^\d/.test(sample.trim()) ? 'dayFirst' : 'monthFirst';
}

export function resolveDateOrder(setting: DateFormat, locale: string): DateOrder {
  return setting === 'system' ? localeDateOrder(locale) : setting;
}

export type DayPeriods = { am: string; pm: string };

/** "23:05" or "11:05 PM". Built by hand so 12/24 h does not depend on the engine's Intl options. */
export function formatClock(ms: number, is24Hour: boolean, periods: DayPeriods): string {
  const d = new Date(ms);
  const h = d.getHours();
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (is24Hour) return `${String(h).padStart(2, '0')}:${mm}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm} ${h < 12 ? periods.am : periods.pm}`;
}

/** Weekday, day and short month in the chosen order: "Sun, 20 Dec" or "Sun, Dec 20". */
export function formatShortDate(ms: number, locale: string, order: DateOrder): string {
  const d = new Date(ms);
  const weekday = d.toLocaleDateString(locale, { weekday: 'short' });
  const month = d.toLocaleDateString(locale, { month: 'short' });
  const day = d.getDate();
  return order === 'dayFirst' ? `${weekday}, ${day} ${month}` : `${weekday}, ${month} ${day}`;
}
