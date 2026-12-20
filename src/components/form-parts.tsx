import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/i18n';

/** The controls of one section, stacked with no surface behind them. */
export function Group({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

/** A labelled control. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <ThemedText type="label" color="textSecondary">
        {label}
      </ThemedText>
      {children}
    </View>
  );
}

export function Hint({ children }: { children: string }) {
  return (
    <ThemedText type="caption" color="textSecondary">
      {children}
    </ThemedText>
  );
}

export function SaveError({ failed }: { failed: boolean }) {
  const { t } = useI18n();
  if (!failed) return null;
  return (
    <ThemedText type="caption" color="danger">
      {t('settings.saveFailed')}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.three },
  field: { gap: Spacing.two },
});
