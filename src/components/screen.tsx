import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/** Scrollable tab screen with a title. `gap` is the space between its children (sections). */
export function Screen({
  title,
  gap = Spacing.three,
  children,
}: {
  title?: string;
  gap?: number;
  children: ReactNode;
}) {
  const colors = useTheme();
  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { gap }]}>
        {title ? <ThemedText type="title">{title}</ThemedText> : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: Spacing.three,
    paddingBottom: Spacing.six + Spacing.five,
  },
});
