import { Button, Host } from '@expo/ui';
// Android-only app: Compose components are safe to use directly.
import { AlertDialog, Text, TextButton } from '@expo/ui/jetpack-compose';
import { useSQLiteContext } from 'expo-sqlite';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { SOURCES } from '@/constants/sources';
import { useLatestLevelReset } from '@/hooks/use-level-resets';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { insertLevelReset } from '@/storage/level-resets-repo';

export function SettingsScreen() {
  const { t } = useI18n();
  return (
    <Screen title={t('tabs.settings')} gap={Spacing.five}>
      <ThemedText color="textSecondary">{t('settings.placeholder')}</ThemedText>

      <Section title={t('settings.levelTitle')}>
        <ResetLevelCard />
      </Section>

      <Section title={t('settings.disclaimersTitle')}>
        <ThemedView background="surface" style={styles.card}>
          <ThemedText>{t('disclaimers.estimates')}</ThemedText>
          <ThemedText>{t('disclaimers.medical')}</ThemedText>
        </ThemedView>
      </Section>

      <Section title={t('settings.sourcesTitle')}>
        <ThemedView background="surface" style={styles.card}>
          {SOURCES.map((s) => (
            <Pressable key={s.url} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(s.url)}>
              <ThemedText color="primary" style={styles.link}>
                {s.title}
              </ThemedText>
            </Pressable>
          ))}
        </ThemedView>
      </Section>
    </Screen>
  );
}

/** Sets the caffeine level to 0 now, after a confirm dialog. Drinks stay logged (data.md §2 Level reset). */
function ResetLevelCard() {
  const db = useSQLiteContext();
  const colors = useTheme();
  const { t, formatDate, formatTime } = useI18n();
  const lastReset = useLatestLevelReset();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  const reset = async () => {
    setConfirming(false);
    setFailed(false);
    try {
      await insertLevelReset(db, Date.now());
    } catch {
      setFailed(true);
    }
  };

  return (
    <ThemedView background="surface" style={styles.card}>
      <ThemedText>{t('settings.resetLevelInfo')}</ThemedText>
      <Host matchContents seedColor={colors.primary}>
        <Button variant="outlined" label={t('settings.resetLevel')} onPress={() => setConfirming(true)} />
      </Host>
      {lastReset != null ? (
        <ThemedText type="caption" color="textSecondary">
          {t('settings.lastReset', { date: formatDate(lastReset), time: formatTime(lastReset) })}
        </ThemedText>
      ) : null}
      {failed ? (
        <ThemedText type="caption" color="danger">
          {t('settings.resetFailed')}
        </ThemedText>
      ) : null}

      {confirming ? (
        <Host matchContents seedColor={colors.primary}>
          <AlertDialog onDismissRequest={() => setConfirming(false)}>
            <AlertDialog.Title>
              <Text>{t('settings.resetConfirmTitle')}</Text>
            </AlertDialog.Title>
            <AlertDialog.Text>
              <Text>{t('settings.resetConfirmText')}</Text>
            </AlertDialog.Text>
            <AlertDialog.ConfirmButton>
              <TextButton onClick={reset}>
                <Text>{t('settings.resetConfirm')}</Text>
              </TextButton>
            </AlertDialog.ConfirmButton>
            <AlertDialog.DismissButton>
              <TextButton onClick={() => setConfirming(false)}>
                <Text>{t('settings.cancel')}</Text>
              </TextButton>
            </AlertDialog.DismissButton>
          </AlertDialog>
        </Host>
      ) : null}
    </ThemedView>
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
