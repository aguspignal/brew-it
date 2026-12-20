/**
 * Minimal typed i18n. Language, time format and date format come from the settings;
 * "system" follows the phone (Spanish for any Spanish locale, English otherwise).
 */
import { useCalendars, useLocales } from 'expo-localization';
import { useCallback, useMemo } from 'react';

import { useSettings } from '@/hooks/use-settings';

import {
  formatClock,
  formatShortDate,
  localeDateOrder,
  resolveDateOrder,
  resolveIs24Hour,
  resolveLanguage,
  resolveLocale,
} from './format';
import { type TParams, translate, weekdayAbbreviation } from './translate';
import type { TKey } from './types';

export type { DateFormat, LanguageSetting, TimeFormat } from './format';
export type { TParams } from './translate';
export type { Language, TKey } from './types';

export function useI18n() {
  const { settings } = useSettings();
  const [primary] = useLocales();
  const [calendar] = useCalendars();

  const lang = resolveLanguage(settings.language, primary?.languageCode);
  /** BCP 47 tag for Intl formatting, e.g. "es-AR". */
  const locale = resolveLocale(lang, primary?.languageTag, primary?.regionCode);
  const phoneUses24Hour = calendar?.uses24hourClock;
  const is24Hour = resolveIs24Hour(settings.timeFormat, phoneUses24Hour, locale);
  const dateOrder = resolveDateOrder(settings.dateFormat, locale);

  /** What "system" resolves to, for labelling the phone-setting choices. */
  const phone = useMemo(
    () => ({
      lang: resolveLanguage('system', primary?.languageCode),
      is24Hour: resolveIs24Hour('system', phoneUses24Hour, locale),
      dateOrder: localeDateOrder(locale),
    }),
    [primary?.languageCode, phoneUses24Hour, locale],
  );

  const t = useCallback((key: TKey, params?: TParams) => translate(lang, key, params), [lang]);

  const periods = useMemo(() => ({ am: translate(lang, 'time.am'), pm: translate(lang, 'time.pm') }), [lang]);

  /** Clock time in the chosen 12/24 h format. Pass `is24` to preview the other format. */
  const formatTime = useCallback(
    (ms: number, is24 = is24Hour) => formatClock(ms, is24, periods),
    [is24Hour, periods],
  );

  /** Weekday, day and short month in the chosen order. Pass `order` to preview another one. */
  const formatDate = useCallback(
    (ms: number, order = dateOrder) => formatShortDate(ms, locale, order),
    [locale, dateOrder],
  );

  /** Weekday as its first three letters, e.g. "Mon" or "Mié" (bar chart labels). */
  const formatWeekday = useCallback(
    (ms: number) => weekdayAbbreviation(new Date(ms).toLocaleDateString(locale, { weekday: 'long' }), locale),
    [locale],
  );

  return useMemo(
    () => ({ lang, locale, is24Hour, phone, t, formatTime, formatDate, formatWeekday }),
    [lang, locale, is24Hour, phone, t, formatTime, formatDate, formatWeekday],
  );
}
