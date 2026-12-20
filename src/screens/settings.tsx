import { Button, Host } from '@expo/ui';
// Android-only app: Compose components are safe to use directly.
import { AlertDialog, Icon, ListItem, Text, TextButton } from '@expo/ui/jetpack-compose';
import { clickable, fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Group } from '@/components/form-parts';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { ThemedText } from '@/components/themed-text';
import { Spacing, Type } from '@/constants/theme';
import { SOURCES } from '@/constants/sources';
import { useLatestLevelReset } from '@/hooks/use-level-resets';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { insertLevelReset } from '@/storage/level-resets-repo';

export function SettingsScreen() {
  const { t } = useI18n();
  return (
    <Screen title={t('tabs.settings')} gap={Spacing.five}>
      <PreferencesRow />

      <Section title={t('settings.levelTitle')}>
        <ResetLevel />
      </Section>

      <Section title={t('settings.disclaimersTitle')}>
        <Group>
          <ThemedText>{t('disclaimers.estimates')}</ThemedText>
          <ThemedText>{t('disclaimers.medical')}</ThemedText>
        </Group>
      </Section>

      <Section title={t('settings.sourcesTitle')}>
        <Group>
          {SOURCES.map((s) => (
            <Pressable key={s.url} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(s.url)}>
              <ThemedText color="primary" style={styles.link}>
                {s.title}
              </ThemedText>
            </Pressable>
          ))}
        </Group>
      </Section>
    </Screen>
  );
}

const CHEVRON_ICON = require('@/assets/icons/chevron_right.xml');
const TITLE_STYLE = {
  fontSize: Type.subtitle.fontSize,
  lineHeight: Type.subtitle.lineHeight,
  fontWeight: Type.subtitle.fontWeight,
} as const;

/** Opens the Preferences screen. Bleeds to the screen edges like a native list row. */
function PreferencesRow() {
  const colors = useTheme();
  const { t } = useI18n();
  return (
    <Host matchContents={{ vertical: true }} seedColor={colors.primary} style={styles.row}>
      <ListItem
        colors={{
          containerColor: 'transparent',
          contentColor: colors.text,
          trailingContentColor: colors.textSecondary,
        }}
        modifiers={[fillMaxWidth(), clickable(() => router.push('/preferences'))]}>
        <ListItem.HeadlineContent>
          {/* Same size as the section titles (ThemedText "subtitle"). */}
          <Text style={TITLE_STYLE}>{t('preferences.title')}</Text>
        </ListItem.HeadlineContent>
        <ListItem.TrailingContent>
          <Icon source={CHEVRON_ICON} size={24} />
        </ListItem.TrailingContent>
      </ListItem>
    </Host>
  );
}

/** Sets the caffeine level to 0 now, after a confirm dialog. Drinks stay logged (data.md §2 Level reset). */
function ResetLevel() {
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
    <Group>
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
    </Group>
  );
}

const styles = StyleSheet.create({
  // Cancels the screen padding so the row and its ripple reach the edges; ListItem pads its content.
  row: { marginHorizontal: -Spacing.three },
  link: { textDecorationLine: 'underline' },
});
