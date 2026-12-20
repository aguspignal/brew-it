import { en } from './en';
import { es } from './es';
import { languageFromTag, translate, weekdayAbbreviation } from './index';

const keysOf = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'string' ? [`${prefix}${k}`] : keysOf(v as object, `${prefix}${k}.`),
  );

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
