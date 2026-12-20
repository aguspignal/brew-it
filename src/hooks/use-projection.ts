import { useMemo } from 'react';

import { dailyStatus, dailyTotalMg } from '@/domain/limits';
import { project } from '@/domain/projection';
import { startOfLocalDay } from '@/domain/time-of-day';
import { toIntake } from '@/storage/drinks-repo';

import { useRecentDrinks } from './use-drinks';
import { useRecentLevelResets } from './use-level-resets';
import { useNow } from './use-now';
import { useSettings } from './use-settings';

/** Everything the Today screen shows, recomputed every minute and on every change. */
export function useProjection() {
  const { settings } = useSettings();
  const drinks = useRecentDrinks();
  const resets = useRecentLevelResets();
  const now = useNow();

  return useMemo(() => {
    const intakes = drinks.map(toIntake);
    const todayStart = startOfLocalDay(now);
    return {
      now,
      projection: project(intakes, settings.halfLife, settings.sleep, now, resets),
      today: dailyStatus(dailyTotalMg(intakes, now), settings.limits),
      /** Drinks that started today, newest first. */
      todayDrinks: drinks.filter((d) => startOfLocalDay(d.startedAt) === todayStart).reverse(),
      /** Latest level reset that is not in the future, or null. */
      lastResetMs: resets.findLast((r) => r <= now) ?? null,
      /** Start times of the loaded drinks and the level resets, for the chart's markers. */
      drinkTimesMs: drinks.map((d) => d.startedAt),
      resetsMs: resets,
    };
  }, [drinks, resets, now, settings]);
}
