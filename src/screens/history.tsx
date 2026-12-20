import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { DrinkList } from '@/components/drink-list/drink-list';
import { useDrinkDeletion } from '@/components/drink-list/use-drink-deletion';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { WeeklyChart } from '@/components/weekly-chart/weekly-chart';
import { Spacing } from '@/constants/theme';
import { dailyStatus, recentDailyTotals } from '@/domain/limits';
import { atTimeOfDay, groupByLocalDay, startOfLocalDay } from '@/domain/time-of-day';
import { useDrinksSince } from '@/hooks/use-drinks';
import { useNow } from '@/hooks/use-now';
import { useSettings } from '@/hooks/use-settings';
import { useI18n } from '@/i18n';
import { toIntake } from '@/storage/drinks-repo';

/** Days shown, ending with today: in the bar chart and in the list. */
export const HISTORY_DAYS = 7;

/** History screen: caffeine per day for the last week as bars against the limit, then the drinks by day. */
export function HistoryScreen() {
  const { t, formatDate } = useI18n();
  const { settings } = useSettings();
  const now = useNow();
  const deletion = useDrinkDeletion(Spacing.three);

  const todayStart = startOfLocalDay(now);
  const drinks = useDrinksSince(atTimeOfDay(todayStart, 0, -(HISTORY_DAYS - 1)));
  const days = useMemo(() => groupByLocalDay([...drinks].reverse(), (d) => d.startedAt), [drinks]);
  const totals = useMemo(
    () => recentDailyTotals(drinks.map(toIntake), todayStart, HISTORY_DAYS),
    [drinks, todayStart],
  );

  return (
    <View style={styles.root}>
      <Screen title={t('tabs.history')}>
        <View style={styles.chart}>
          <WeeklyChart days={totals} limitMg={settings.limits.dailyMg} todayMs={todayStart} />
        </View>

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
                <ThemedText type="label">{dayMs === todayStart ? t('history.today') : formatDate(dayMs)}</ThemedText>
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
  /** Added to the screen gap, so the chart stands apart from the list. */
  chart: { marginBottom: Spacing.three },
  day: { gap: Spacing.two },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
  },
});
