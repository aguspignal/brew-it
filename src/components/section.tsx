import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';

/** A screen section: an optional heading kept close to its content. */
export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.root}>
      {title ? <ThemedText type="subtitle">{title}</ThemedText> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.two },
});
