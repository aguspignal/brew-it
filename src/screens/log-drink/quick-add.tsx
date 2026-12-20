import { Button, Column, Host } from '@expo/ui';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { type Estimate } from '@/domain/drinks/estimate';
import { estimateEspressoDrink, estimateServing } from '@/domain/drinks/servings';
import { useTheme } from '@/hooks/use-theme';
import { type TKey, useI18n } from '@/i18n';
import { type DrinkKind, insertDrink } from '@/storage/drinks-repo';

/** Hidden for now (see SHOW_QUICK_ADD in ./index.tsx). Logs a catalog drink at the current time. */

type QuickDrink = {
  nameKey: TKey;
  kind: DrinkKind;
  durationMin: number;
  estimate: Estimate;
  details: Record<string, unknown>;
};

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
}

export function QuickAdd({ onLogged }: { onLogged: () => void }) {
  const db = useSQLiteContext();
  const colors = useTheme();
  const { t } = useI18n();

  return (
    <>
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
              onPress={() => logNow(db, d).then(onLogged)}
            />
          ))}
        </Column>
      </Host>
    </>
  );
}
