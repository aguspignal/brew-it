import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CaffeineChart, type ChartReading } from '@/components/caffeine-chart/caffeine-chart';
import { DrinkList } from '@/components/drink-list/drink-list';
import { useDrinkDeletion } from '@/components/drink-list/use-drink-deletion';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useProjection } from '@/hooks/use-projection';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

/**
 * Today screen: caffeine now with today's total against the limit, the curve and today's drinks.
 * While the user drags along the chart, the number shows the reading at that time instead.
 */
export function TodayScreen() {
  const colors = useTheme();
  const { t, formatTime } = useI18n();
  const { settings } = useSettings();
  const { now, projection, today, todayDrinks, drinkTimesMs, resetsMs } = useProjection();
  const deletion = useDrinkDeletion(FAB_BOTTOM + FAB_HEIGHT + Spacing.two);
  const [reading, setReading] = useState<ChartReading | null>(null);

  return (
    <View style={styles.root}>
      <Screen title={t('tabs.today')} gap={Spacing.five}>
        <View style={styles.levelAndChart}>
          <View style={styles.summary}>
            <ThemedText type="display">
              {t('units.mg', { value: Math.round(reading ? reading.mg : projection.nowMg) })}
            </ThemedText>
            {reading ? (
              <ThemedText color="textSecondary">{t('today.readingAt', { time: formatTime(reading.ms) })}</ThemedText>
            ) : (
              <ThemedText color={today.over ? 'danger' : 'textSecondary'}>
                {t('today.todayTotal', { mg: Math.round(today.totalMg), limit: today.limitMg })}
              </ThemedText>
            )}
          </View>

          <CaffeineChart
            curve={projection.curve}
            nowMs={now}
            thresholdMg={settings.sleep.thresholdMg}
            sleep={settings.sleep}
            drinkTimesMs={drinkTimesMs}
            resetsMs={resetsMs}
            onReadingChange={setReading}
          />
        </View>

        <Section title={t('today.drinksTitle')}>
          {todayDrinks.length > 0 ? (
            <DrinkList drinks={todayDrinks} onDelete={deletion.remove} />
          ) : (
            <ThemedText color="textSecondary">{t('today.noDrinks')}</ThemedText>
          )}
        </Section>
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
  levelAndChart: { gap: Spacing.three },
  summary: { gap: Spacing.one },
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
