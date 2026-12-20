import type { LoggedDrink } from '@/storage/drinks-repo';

import { summarizeDrink } from './drink-summary';

const drink = (over: Partial<LoggedDrink>): LoggedDrink => ({
  id: 'x',
  startedAt: 0,
  durationMin: 5,
  estimate: { mg: 100, lowMg: 75, highMg: 125 },
  kind: 'homeBrew',
  source: 'default',
  label: null,
  details: {},
  createdAt: 0,
  ...over,
});

describe('summarizeDrink', () => {
  it('names a home brew by its method, with grams and decaf', () => {
    expect(
      summarizeDrink(drink({ details: { method: 'aeropress', species: 'arabica', decaf: true, grams: 15, waterMl: 200 } })),
    ).toEqual({ name: { key: 'brewMethods.aeropress' }, decaf: true, grams: 15, method: 'aeropress' });
  });

  it('gives no method to drinks not logged by brewing method', () => {
    expect(summarizeDrink(drink({ kind: 'serving', details: { servingId: 'espressoDouble' } })).method).toBeNull();
    expect(summarizeDrink(drink({ kind: 'custom', label: 'Office coffee' })).method).toBeNull();
  });

  it('names catalog drinks by their id', () => {
    expect(summarizeDrink(drink({ kind: 'serving', details: { servingId: 'espressoDouble' } })).name).toEqual({
      key: 'drinks.espressoDouble',
    });
    expect(summarizeDrink(drink({ kind: 'espressoDrink', details: { drink: 'latte', shots: 2 } })).name).toEqual({
      key: 'drinks.latte',
    });
  });

  it('uses the label of a custom drink', () => {
    expect(summarizeDrink(drink({ kind: 'custom', label: 'Office coffee' })).name).toEqual({ text: 'Office coffee' });
  });

  it('falls back to a generic name for unknown details', () => {
    const s = summarizeDrink(drink({ details: { method: 'percolator', grams: '12' } }));
    expect(s).toEqual({ name: { key: 'drinkList.coffee' }, decaf: false, grams: null, method: null });
    expect(summarizeDrink(drink({ kind: 'serving', details: { servingId: 'toString' } })).name).toEqual({
      key: 'drinkList.coffee',
    });
  });
});
