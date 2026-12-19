import { pickByPriority } from './estimate';
import {
  estimateBottledColdBrew,
  estimateEspressoDrink,
  estimateInstantByGrams,
  estimateServing,
} from './servings';

describe('servings', () => {
  it('scales brewed coffee by volume', () => {
    expect(estimateServing('brewedCoffee').mg).toBe(96);
    expect(estimateServing('brewedCoffee', { volumeMl: 474 }).mg).toBeCloseTo(192);
  });

  it('does not scale fixed servings by volume', () => {
    expect(estimateServing('espressoSingle', { volumeMl: 60 }).mg).toBe(63);
    expect(estimateServing('espressoSingle', { count: 2 }).mg).toBe(126);
  });

  it('uses published ranges for capsules', () => {
    const e = estimateServing('nespressoVertuoMug');
    expect(e).toEqual({ mg: 165, lowMg: 130, highMg: 200 });
  });

  it('falls back to ±25% when no range is known', () => {
    const e = estimateServing('filterCoffeeEu');
    expect(e.lowMg).toBeCloseTo(67.5);
    expect(e.highMg).toBeCloseTo(112.5);
  });

  it('milk drinks are n × espresso', () => {
    expect(estimateEspressoDrink(2).mg).toBe(126);
    expect(estimateEspressoDrink(2, true).mg).toBe(2);
  });

  it('instant coffee by powder weight', () => {
    expect(estimateInstantByGrams(2)).toEqual({ mg: 60, lowMg: 48, highMg: 96 });
  });

  it('bottled cold brew prefers the label', () => {
    expect(estimateBottledColdBrew(300, 180).mg).toBe(180);
    expect(estimateBottledColdBrew(300).mg).toBeCloseTo(375);
  });
});

describe('pickByPriority', () => {
  it('brand > custom > default', () => {
    expect(pickByPriority({ default: 1, custom: 2, brand: 3 })).toBe(3);
    expect(pickByPriority({ default: 1, custom: 2 })).toBe(2);
    expect(pickByPriority({ default: 1 })).toBe(1);
    expect(pickByPriority({})).toBeUndefined();
  });
});
