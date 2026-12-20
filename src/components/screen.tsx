import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/**
 * Scrollable screen with an optional title. `gap` is the space between its children (sections).
 * `edges` are the safe-area sides to pad: the top for tab screens, the bottom under a native header.
 */
export function Screen({
  title,
  gap = Spacing.three,
  edges = ['top'],
  children,
}: {
  title?: string;
  gap?: number;
  edges?: Edge[];
  children: ReactNode;
}) {
  const colors = useTheme();
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: colors.background }]}>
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
