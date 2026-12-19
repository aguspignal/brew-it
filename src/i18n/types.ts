import type { en } from './en';

/** Same shape as the English dictionary, with any string values. */
type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Dictionary = Widen<typeof en>;

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];

/** Dot-path of every string, e.g. "today.inBodyNow". */
export type TKey = Leaves<Dictionary>;

export type Language = 'en' | 'es';
