import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { SOURCES } from '@/constants/sources';
import { useI18n } from '@/i18n';

export function SettingsScreen() {
  const { t } = useI18n();
  return (
    <Screen title={t('tabs.settings')}>
      <ThemedText color="textSecondary">{t('settings.placeholder')}</ThemedText>

      <ThemedText type="subtitle">{t('settings.disclaimersTitle')}</ThemedText>
      <ThemedView background="surface" style={styles.card}>
        <ThemedText>{t('disclaimers.estimates')}</ThemedText>
        <ThemedText>{t('disclaimers.medical')}</ThemedText>
      </ThemedView>

      <ThemedText type="subtitle">{t('settings.sourcesTitle')}</ThemedText>
      <ThemedView background="surface" style={styles.card}>
        {SOURCES.map((s) => (
          <Pressable key={s.url} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(s.url)}>
            <ThemedText color="primary" style={styles.link}>
              {s.title}
            </ThemedText>
          </Pressable>
        ))}
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    gap: Spacing.three,
  },
  link: { textDecorationLine: 'underline' },
});
