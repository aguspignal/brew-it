import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { DrinkList } from '@/components/drink-list/drink-list';
import { useDrinkDeletion } from '@/components/drink-list/use-drink-deletion';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { dailyStatus } from '@/domain/limits';
import { atTimeOfDay, groupByLocalDay, startOfLocalDay } from '@/domain/time-of-day';
import { useDrinksSince } from '@/hooks/use-drinks';
import { useNow } from '@/hooks/use-now';
import { useSettings } from '@/hooks/use-settings';
import { useI18n } from '@/i18n';

/** Full days shown before today. Today's drinks are on the Today screen. */
export const HISTORY_DAYS = 7;

export function HistoryScreen() {
  const { t, formatDate } = useI18n();
  const { settings } = useSettings();
  const now = useNow();
  const deletion = useDrinkDeletion(Spacing.three);

  const todayStart = startOfLocalDay(now);
  const drinks = useDrinksSince(atTimeOfDay(todayStart, 0, -HISTORY_DAYS));
  const days = useMemo(
    () =>
      groupByLocalDay(
        drinks.filter((d) => d.startedAt < todayStart).reverse(),
        (d) => d.startedAt,
      ),
    [drinks, todayStart],
  );

  return (
    <View style={styles.root}>
      <Screen title={t('tabs.history')}>
        <ThemedText color="textSecondary">{t('history.subtitle', { days: HISTORY_DAYS })}</ThemedText>

        {days.length === 0 ? (
          <ThemedText color="textSecondary">{t('history.empty', { days: HISTORY_DAYS })}</ThemedText>
        ) : null}

        {days.map(({ dayMs, items }) => {
          const status = dailyStatus(
            items.reduce((sum, d) => sum + d.estimate.mg, 0),
            settings.limits,
          );
          return (
            <View key={dayMs} style={styles.day}>
              <View style={styles.dayHeader}>
                <ThemedText type="label">{formatDate(dayMs)}</ThemedText>
                <ThemedText type="label" color={status.over ? 'danger' : 'textSecondary'}>
                  {t('history.dayTotal', { mg: Math.round(status.totalMg), limit: status.limitMg })}
                </ThemedText>
              </View>
              <DrinkList drinks={items} onDelete={deletion.remove} />
            </View>
          );
        })}
      </Screen>

      {deletion.snackbar}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  day: { gap: Spacing.two },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
  },
});
