import { Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet } from 'react-native';

import { Group } from '@/components/form-parts';
import { Screen } from '@/components/screen';
import { Section } from '@/components/section';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { LEGAL_LINKS } from '@/constants/legal';
import { SOURCES } from '@/constants/sources';
import { useI18n } from '@/i18n';

/** Disclaimers, sources and legal documents, opened from Settings over the tabs. The native header has the title and back arrow. */
export function InformationScreen() {
  const { t } = useI18n();
  return (
    <>
      <Stack.Screen options={{ title: t('information.title') }} />
      <Screen edges={['bottom']} gap={Spacing.five}>
        <Section title={t('information.disclaimersTitle')}>
          <Group>
            <ThemedText>{t('disclaimers.estimates')}</ThemedText>
            <ThemedText>{t('disclaimers.medical')}</ThemedText>
          </Group>
        </Section>

        <Section title={t('information.sourcesTitle')}>
          <Group>
            {SOURCES.map((s) => (
              <ExternalLink key={s.url} label={s.title} url={s.url} />
            ))}
          </Group>
        </Section>

        <Section title={t('information.legalTitle')}>
          <Group>
            {LEGAL_LINKS.map((l) => (
              <ExternalLink key={l.key} label={t(`information.${l.key}`)} url={l.url} />
            ))}
          </Group>
        </Section>
      </Screen>
    </>
  );
}

/** Opens `url` in the in-app browser; greyed out and inert when there is no url yet. */
function ExternalLink({ label, url }: { label: string; url: string | null }) {
  if (url == null) {
    return (
      <ThemedText color="textSecondary" accessibilityState={{ disabled: true }}>
        {label}
      </ThemedText>
    );
  }
  return (
    <Pressable accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(url)}>
      <ThemedText color="primary" style={styles.link}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { textDecorationLine: 'underline' },
});
