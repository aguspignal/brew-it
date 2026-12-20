import { Button, Host } from '@expo/ui';
// Android-only app: Compose components are safe to use directly.
import { AlertDialog, Icon, ListItem, Text, TextButton } from '@expo/ui/jetpack-compose';
import { clickable, fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { type Href, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Group } from '@/components/form-parts';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { ThemedText } from '@/components/themed-text';
import { Spacing, Type } from '@/constants/theme';
import { useLatestLevelReset } from '@/hooks/use-level-resets';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { insertLevelReset } from '@/storage/level-resets-repo';

export function SettingsScreen() {
  const { t } = useI18n();
  return (
    <Screen title={t('tabs.settings')} gap={Spacing.five}>
      <View style={styles.rows}>
        <NavRow title={t('preferences.title')} icon={PREFERENCES_ICON} href="/preferences" />
        <NavRow title={t('information.title')} icon={INFORMATION_ICON} href="/information" />
      </View>

      <Section title={t('settings.levelTitle')}>
        <ResetLevel />
      </Section>
    </Screen>
  );
}

const PREFERENCES_ICON = require('@/assets/icons/tune.xml');
const INFORMATION_ICON = require('@/assets/icons/info.xml');
const TITLE_STYLE = {
  fontSize: Type.subtitle.fontSize,
  lineHeight: Type.subtitle.lineHeight,
  fontWeight: Type.subtitle.fontWeight,
} as const;

/** Opens another screen over the tabs, with an icon before its title. Bleeds to the screen edges like a native list row. */
function NavRow({ title, icon, href }: { title: string; icon: number; href: Href }) {
  const colors = useTheme();
  return (
    <Host matchContents={{ vertical: true }} seedColor={colors.primary} style={styles.row}>
      <ListItem
        colors={{
          containerColor: 'transparent',
          contentColor: colors.text,
          leadingContentColor: colors.textSecondary,
        }}
        modifiers={[fillMaxWidth(), clickable(() => router.push(href))]}>
        <ListItem.LeadingContent>
          <Icon source={icon} size={24} />
        </ListItem.LeadingContent>
        <ListItem.HeadlineContent>
          {/* Same size as the section titles (ThemedText "subtitle"). */}
          <Text style={TITLE_STYLE}>{title}</Text>
        </ListItem.HeadlineContent>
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
  // The rows sit back to back. The negative margin takes back part of the ListItems' own padding,
  // so they sit closer to the title above and the section below.
  rows: { marginVertical: -Spacing.two },
  // Cancels the screen padding so the row and its ripple reach the edges; ListItem pads its content.
  row: { marginHorizontal: -Spacing.three },
});
