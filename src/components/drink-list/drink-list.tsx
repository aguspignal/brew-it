import { Host } from '@expo/ui';
// Android-only app: Compose components are safe to use directly.
import { Icon, IconButton } from '@expo/ui/jetpack-compose';
import { StyleSheet, View } from 'react-native';

import { drinkIconFor } from '@/components/brew-method-icons';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import type { LoggedDrink } from '@/storage/drinks-repo';

import { summarizeDrink } from './drink-summary';

const DELETE_ICON = require('@/assets/icons/delete.xml');
const DRINK_ICON_SIZE = 24;

type Props = {
  drinks: readonly LoggedDrink[];
  onDelete: (drink: LoggedDrink) => void;
};

/** A card with one row per drink: method icon, name, time and dose, caffeine, and a delete button. */
export function DrinkList({ drinks, onDelete }: Props) {
  return (
    <ThemedView background="surface" style={styles.card}>
      {drinks.map((d, i) => (
        <DrinkRow key={d.id} drink={d} first={i === 0} onDelete={onDelete} />
      ))}
    </ThemedView>
  );
}

function DrinkRow({ drink, first, onDelete }: { drink: LoggedDrink; first: boolean; onDelete: Props['onDelete'] }) {
  const colors = useTheme();
  const { t, locale, formatTime } = useI18n();
  const summary = summarizeDrink(drink);

  const name = 'key' in summary.name ? t(summary.name.key) : summary.name.text;
  const title = summary.decaf ? `${name} · ${t('log.decaf')}` : name;
  const time = formatTime(drink.startedAt);
  const dose =
    summary.grams != null
      ? t('units.grams', { value: summary.grams.toLocaleString(locale, { maximumFractionDigits: 1 }) })
      : null;

  return (
    <View
      style={[
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.outline },
      ]}>
      <Host matchContents style={styles.icon}>
        <Icon source={drinkIconFor(summary.method)} size={DRINK_ICON_SIZE} tint={colors.primary} />
      </Host>
      <View style={styles.text}>
        <ThemedText numberOfLines={1}>{title}</ThemedText>
        <ThemedText type="caption" color="textSecondary">
          {dose ? `${time} · ${dose}` : time}
        </ThemedText>
      </View>
      <ThemedText type="label">{t('units.mg', { value: Math.round(drink.estimate.mg) })}</ThemedText>
      <Host matchContents seedColor={colors.primary}>
        <IconButton onClick={() => onDelete(drink)}>
          <Icon
            source={DELETE_ICON}
            size={24}
            tint={colors.textSecondary}
            contentDescription={t('drinkList.delete', { name: title, time })}
          />
        </IconButton>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.medium,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  // With the row gap, Material's 16 dp between a leading icon and its text.
  icon: { marginRight: Spacing.two },
  text: { flex: 1, gap: Spacing.half },
});
