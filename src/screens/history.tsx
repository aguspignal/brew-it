import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useI18n } from '@/i18n';

export function HistoryScreen() {
  const { t } = useI18n();
  return (
    <Screen title={t('tabs.history')}>
      <ThemedText color="textSecondary">{t('history.placeholder')}</ThemedText>
    </Screen>
  );
}
