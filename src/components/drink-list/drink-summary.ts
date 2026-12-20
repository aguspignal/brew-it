/** What a drink row shows, read from a logged drink's stored inputs. Pure, so it can be unit tested. */
import { BREW_YIELD_MG_PER_G, type BrewMethod } from '@/domain/drinks/home-brew';
import type { TKey } from '@/i18n';
import { en } from '@/i18n/en';
import type { LoggedDrink } from '@/storage/drinks-repo';

export type DrinkSummary = {
  /** Dictionary key of the name, or the user's own text for custom drinks. */
  name: { key: TKey } | { text: string };
  decaf: boolean;
  /** Coffee dose, when the drink was logged by weight. */
  grams: number | null;
  /** Brewing method of a home brew, which picks the row's icon; null for other drinks. */
  method: BrewMethod | null;
};

const has = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const isBrewMethod = (v: unknown): v is BrewMethod => has(BREW_YIELD_MG_PER_G, v);
const isDrinkId = (v: unknown): v is keyof typeof en.drinks => has(en.drinks, v);

export function summarizeDrink(drink: LoggedDrink): DrinkSummary {
  const { details } = drink;
  const decaf = details.decaf === true;
  const grams = typeof details.grams === 'number' ? details.grams : null;
  const base = { decaf, grams, method: null };

  if (drink.kind === 'homeBrew' && isBrewMethod(details.method)) {
    return { ...base, method: details.method, name: { key: `brewMethods.${details.method}` } };
  }
  if (drink.label) return { ...base, name: { text: drink.label } };
  const catalogId =
    drink.kind === 'serving' ? details.servingId : drink.kind === 'espressoDrink' ? details.drink : undefined;
  if (isDrinkId(catalogId)) return { ...base, name: { key: `drinks.${catalogId}` } };
  return { ...base, name: { key: 'drinkList.coffee' } };
}
