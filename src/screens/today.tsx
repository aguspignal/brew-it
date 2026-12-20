import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CaffeineChart } from '@/components/caffeine-chart/caffeine-chart';
import { DrinkList } from '@/components/drink-list/drink-list';
import { useDrinkDeletion } from '@/components/drink-list/use-drink-deletion';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { startOfLocalDay } from '@/domain/time-of-day';
import { useProjection } from '@/hooks/use-projection';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/** Today screen: caffeine now, the curve, the bedtime outlook, today's total and today's drinks. */
export function TodayScreen() {
  const colors = useTheme();
  const { t, formatTime } = useI18n();
  const { settings } = useSettings();
  const { now, projection, today, todayDrinks, lastResetMs, drinkTimesMs, resetsMs } = useProjection();
  const deletion = useDrinkDeletion(FAB_BOTTOM + FAB_HEIGHT + Spacing.two);
  const threshold = settings.sleep.thresholdMg;
  const below = projection.belowThresholdAtMs;
  const resetToday = lastResetMs != null && startOfLocalDay(lastResetMs) === startOfLocalDay(now);

  const belowText =
    below == null
      ? t('today.belowThresholdNotSoon', { mg: threshold })
      : below <= now
        ? t('today.belowThresholdNow', { mg: threshold })
        : t('today.belowThresholdAt', { mg: threshold, time: formatTime(below) });

  return (
    <View style={styles.root}>
      <Screen title={t('tabs.today')}>
        <ThemedView background="surface" style={styles.card}>
          <ThemedText type="label" color="textSecondary">
            {t('today.inBodyNow')}
          </ThemedText>
          <ThemedText type="display">{t('units.mg', { value: Math.round(projection.nowMg) })}</ThemedText>
          {resetToday ? (
            <ThemedText type="caption" color="textSecondary">
              {t('today.resetAt', { time: formatTime(lastResetMs) })}
            </ThemedText>
          ) : null}
        </ThemedView>

        <CaffeineChart
          curve={projection.curve}
          nowMs={now}
          thresholdMg={threshold}
          sleep={settings.sleep}
          drinkTimesMs={drinkTimesMs}
          resetsMs={resetsMs}
        />

        <ThemedView background="surface" style={styles.card}>
          <ThemedText type="label" color="textSecondary">
            {t('today.atBedtime', { time: formatTime(projection.bedtime.startMs) })}
          </ThemedText>
          <ThemedText type="subtitle" color={projection.bedtime.overThreshold ? 'warning' : 'good'}>
            {t('units.mg', { value: Math.round(projection.bedtime.mg) })}
          </ThemedText>
          <ThemedText color="textSecondary">{belowText}</ThemedText>
        </ThemedView>

        <ThemedView background="surface" style={styles.card}>
          <ThemedText color={today.over ? 'danger' : 'text'}>
            {t('today.todayTotal', { mg: Math.round(today.totalMg), limit: today.limitMg })}
          </ThemedText>
        </ThemedView>

        <ThemedText type="subtitle">{t('today.drinksTitle')}</ThemedText>
        {todayDrinks.length > 0 ? (
          <DrinkList drinks={todayDrinks} onDelete={deletion.remove} />
        ) : (
          <ThemedText color="textSecondary">{t('today.noDrinks')}</ThemedText>
        )}
      </Screen>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('today.addDrink')}
        onPress={() => router.push('/log-drink')}
        android_ripple={{ color: colors.onPrimary, borderless: false }}
        style={[styles.fab, { backgroundColor: colors.primary }]}>
        <ThemedText type="subtitle" style={{ color: colors.onPrimary }}>
          +
        </ThemedText>
        <ThemedText type="label" style={{ color: colors.onPrimary }}>
          {t('today.addDrink')}
        </ThemedText>
      </Pressable>

      {deletion.snackbar}
    </View>
  );
}

const FAB_HEIGHT = 56;
const FAB_BOTTOM = Spacing.three;

const styles = StyleSheet.create({
  root: { flex: 1 },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    gap: Spacing.one,
  },
  fab: {
    position: 'absolute',
    right: Spacing.three,
    bottom: FAB_BOTTOM,
    height: FAB_HEIGHT,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    overflow: 'hidden',
    elevation: 3,
  },
});
