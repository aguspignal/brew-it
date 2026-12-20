import { en } from './en';
import { es } from './es';
import {
  formatClock,
  formatShortDate,
  languageFromTag,
  localeDateOrder,
  resolveDateOrder,
  resolveIs24Hour,
  resolveLanguage,
  resolveLocale,
} from './format';
import { translate, weekdayAbbreviation } from './translate';

const keysOf = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'string' ? [`${prefix}${k}`] : keysOf(v as object, `${prefix}${k}.`),
  );

/** Intl may use narrow or no-break spaces; compare with plain ones. */
const plain = (s: string) => s.replace(/\s/g, ' ');

const at = (h: number, m = 0) => new Date(2026, 11, 20, h, m).getTime(); // Sunday 20 Dec 2026
const EN_PERIODS = { am: en.time.am, pm: en.time.pm };

describe('i18n', () => {
  it('Spanish has exactly the English keys', () => {
    expect(keysOf(es).sort()).toEqual(keysOf(en).sort());
  });

  it('picks Spanish for any Spanish locale, English otherwise', () => {
    expect(languageFromTag('es')).toBe('es');
    expect(languageFromTag('ES')).toBe('es');
    expect(languageFromTag('en')).toBe('en');
    expect(languageFromTag('pt')).toBe('en');
    expect(languageFromTag(undefined)).toBe('en');
  });

  it('shortens weekday names to their first three letters, capitalized', () => {
    expect(weekdayAbbreviation('Thursday', 'en')).toBe('Thu');
    expect(weekdayAbbreviation('miércoles', 'es')).toBe('Mié');
    expect(weekdayAbbreviation('sábado', 'es')).toBe('Sáb');
    expect(weekdayAbbreviation('lun.', 'es')).toBe('Lun');
  });

  it('interpolates placeholders', () => {
    expect(translate('en', 'today.todayTotal', { mg: 126, limit: 400 })).toBe('Total: 126 of 400 mg');
    expect(translate('es', 'today.todayTotal', { mg: 126, limit: 400 })).toBe('Total: 126 de 400 mg');
  });
});

describe('language setting', () => {
  it('follows the phone for "system", else uses the chosen language', () => {
    expect(resolveLanguage('system', 'es')).toBe('es');
    expect(resolveLanguage('system', 'de')).toBe('en');
    expect(resolveLanguage('en', 'es')).toBe('en');
    expect(resolveLanguage('es', 'en')).toBe('es');
  });

  it('keeps the phone locale when it matches, else pairs the language with the phone region', () => {
    expect(resolveLocale('es', 'es-AR', 'AR')).toBe('es-AR');
    expect(resolveLocale('es', 'en-US', 'US')).toBe('es-US');
    expect(resolveLocale('en', 'es-AR', 'AR')).toBe('en-AR');
    expect(resolveLocale('en', 'de-DE', null)).toBe('en');
    expect(resolveLocale('es', undefined, undefined)).toBe('es');
  });
});

describe('time format', () => {
  it('writes 24 h times with two-digit hours', () => {
    expect(formatClock(at(23, 5), true, EN_PERIODS)).toBe('23:05');
    expect(formatClock(at(0, 0), true, EN_PERIODS)).toBe('00:00');
    expect(formatClock(at(8, 30), true, EN_PERIODS)).toBe('08:30');
  });

  it('writes 12 h times with the day period', () => {
    expect(formatClock(at(23, 5), false, EN_PERIODS)).toBe('11:05 PM');
    expect(formatClock(at(0, 0), false, EN_PERIODS)).toBe('12:00 AM');
    expect(formatClock(at(12, 0), false, EN_PERIODS)).toBe('12:00 PM');
    expect(formatClock(at(8, 30), false, { am: es.time.am, pm: es.time.pm })).toBe('8:30 a. m.');
  });

  it('follows the phone for "system", falling back to the locale', () => {
    expect(resolveIs24Hour('h24', false, 'en-US')).toBe(true);
    expect(resolveIs24Hour('h12', true, 'es-ES')).toBe(false);
    expect(resolveIs24Hour('system', true, 'en-US')).toBe(true);
    expect(resolveIs24Hour('system', false, 'es-ES')).toBe(false);
    expect(resolveIs24Hour('system', null, 'en-US')).toBe(false);
    expect(resolveIs24Hour('system', null, 'es-ES')).toBe(true);
  });
});

describe('date format', () => {
  it('reads the day/month order from the locale for "system"', () => {
    expect(localeDateOrder('en-US')).toBe('monthFirst');
    expect(localeDateOrder('en-GB')).toBe('dayFirst');
    expect(localeDateOrder('es-AR')).toBe('dayFirst');
    expect(resolveDateOrder('system', 'en-US')).toBe('monthFirst');
    expect(resolveDateOrder('dayFirst', 'en-US')).toBe('dayFirst');
    expect(resolveDateOrder('monthFirst', 'es-ES')).toBe('monthFirst');
  });

  it('writes weekday, day and short month in the chosen order', () => {
    expect(plain(formatShortDate(at(12), 'en-US', 'monthFirst'))).toBe('Sun, Dec 20');
    expect(plain(formatShortDate(at(12), 'en-US', 'dayFirst'))).toBe('Sun, 20 Dec');
    expect(plain(formatShortDate(at(12), 'es-ES', 'dayFirst'))).toBe('dom, 20 dic');
  });
});
