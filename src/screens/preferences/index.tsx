import { Stack } from 'expo-router';

import { Screen } from '@/components/screen';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { DailyLimitSection, FormatSection, HalfLifeSection, SleepSection } from './sections';

/** Personal preferences, opened from Settings over the tabs. The native header has the title and back arrow. */
export function PreferencesScreen() {
  const { t } = useI18n();
  return (
    <>
      <Stack.Screen options={{ title: t('preferences.title') }} />
      <Screen edges={['bottom']} gap={Spacing.five}>
        <HalfLifeSection />
        <DailyLimitSection />
        <SleepSection />
        <FormatSection />
      </Screen>
    </>
  );
}
