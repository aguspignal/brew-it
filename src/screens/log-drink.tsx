import { Button, Column, Host } from '@expo/ui';
import { router } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { type Estimate } from '@/domain/drinks/estimate';
import { estimateEspressoDrink, estimateServing } from '@/domain/drinks/servings';
import { useTheme } from '@/hooks/use-theme';
import { type TKey, useI18n } from '@/i18n';
import { type DrinkKind, insertDrink } from '@/storage/drinks-repo';

type QuickDrink = {
  nameKey: TKey;
  kind: DrinkKind;
  durationMin: number;
  estimate: Estimate;
  details: Record<string, unknown>;
};

/** Temporary quick-add list so the pipeline can be tried before the real logging flow exists. */
const QUICK_DRINKS: QuickDrink[] = [
  { nameKey: 'drinks.espressoSingle', kind: 'serving', durationMin: 5, estimate: estimateServing('espressoSingle'), details: { servingId: 'espressoSingle' } },
  { nameKey: 'drinks.espressoDouble', kind: 'serving', durationMin: 5, estimate: estimateServing('espressoDouble'), details: { servingId: 'espressoDouble' } },
  { nameKey: 'drinks.latte', kind: 'espressoDrink', durationMin: 15, estimate: estimateEspressoDrink(2), details: { drink: 'latte', shots: 2 } },
  { nameKey: 'drinks.brewedCoffee', kind: 'serving', durationMin: 20, estimate: estimateServing('brewedCoffee'), details: { servingId: 'brewedCoffee', volumeMl: 237 } },
];

async function logNow(db: SQLiteDatabase, d: QuickDrink) {
  await insertDrink(db, {
    startedAt: Date.now(),
    durationMin: d.durationMin,
    estimate: d.estimate,
    kind: d.kind,
    source: 'default',
    label: null,
    details: d.details,
  });
  router.back();
}

export function LogDrinkScreen() {
  const db = useSQLiteContext();
  const colors = useTheme();
  const { t } = useI18n();
  const log = (d: QuickDrink) => logNow(db, d);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ThemedText type="subtitle">{t('log.title')}</ThemedText>
      <ThemedText type="label" color="textSecondary">
        {t('log.quickAdd')}
      </ThemedText>
      <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
        <Column spacing={Spacing.two}>
          {QUICK_DRINKS.map((d) => (
            <Button
              key={d.nameKey}
              variant="outlined"
              label={`${t(d.nameKey)} · ${t('units.mg', { value: Math.round(d.estimate.mg) })}`}
              onPress={() => log(d)}
            />
          ))}
        </Column>
      </Host>
      <ThemedText color="textSecondary">{t('log.placeholder')}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
});
