import { useMemo } from 'react';

import { dailyStatus, dailyTotalMg } from '@/domain/limits';
import { project } from '@/domain/projection';
import { toIntake } from '@/storage/drinks-repo';

import { useRecentDrinks } from './use-drinks';
import { useNow } from './use-now';
import { useSettings } from './use-settings';

/** Everything the Today screen shows, recomputed every minute and on every change. */
export function useProjection() {
  const { settings } = useSettings();
  const drinks = useRecentDrinks();
  const now = useNow();

  return useMemo(() => {
    const intakes = drinks.map(toIntake);
    return {
      now,
      projection: project(intakes, settings.halfLife, settings.sleep, now),
      today: dailyStatus(dailyTotalMg(intakes, now), settings.limits),
    };
  }, [drinks, now, settings]);
}
