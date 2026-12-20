/** Personal preferences: half-life, daily limit, sleep (bedtime and threshold), units and formats, language. */
import { Button, Host, Icon, Row, Text } from '@expo/ui';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { SegmentedControl } from '@expo/ui/community/segmented-control';
// Android-only app: Compose modifiers are safe to pass to universal components.
import { semantics } from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field, Group, Hint, SaveError } from '@/components/form-parts';
import { MenuPicker } from '@/components/menu-picker';
import { Section } from '@/components/section';
import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { HALF_LIFE_DEFAULT_HOURS, HALF_LIFE_LIMITS } from '@/domain/half-life';
import { ADULT_LIMITS, DAILY_LIMIT_RANGE } from '@/domain/limits';
import { SLEEP_DEFAULTS, SLEEP_THRESHOLD_LIMITS, withBedtimeEdge } from '@/domain/projection';
import { type MinutesOfDay, atTimeOfDay } from '@/domain/time-of-day';
import { useNow } from '@/hooks/use-now';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { type DateFormat, type LanguageSetting, type TimeFormat, useI18n } from '@/i18n';
import { type Settings, VOLUME_UNITS } from '@/storage/settings';


const CLOCK_ICON = require('@/assets/icons/schedule.xml');

/** Clock time used to show what each time format looks like. */
const SAMPLE_TIME: MinutesOfDay = 23 * 60;

/** Saves one setting (the app updates at once) and reports whether the last save failed. */
function useSaveSetting() {
  const { update } = useSettings();
  const [failed, setFailed] = useState(false);
  const save = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setFailed(false);
      update(key, value).catch(() => setFailed(true));
    },
    [update],
  );
  return { save, failed };
}

export function HalfLifeSection() {
  const { t, locale } = useI18n();
  const { settings } = useSettings();
  const { save, failed } = useSaveSetting();
  const hours = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });

  return (
    <Section title={t('settings.halfLifeTitle')}>
      <Group>
        <Stepper
          label={t('settings.halfLife')}
          unit={t('units.h')}
          value={settings.halfLifeHours}
          onChange={(v) => save('halfLifeHours', v)}
          {...HALF_LIFE_LIMITS}
          decimals={1}
          hideLabel
        />
        <Hint>
          {t('settings.halfLifeHint', {
            typical: hours(HALF_LIFE_DEFAULT_HOURS),
            min: hours(HALF_LIFE_LIMITS.min),
            max: hours(HALF_LIFE_LIMITS.max),
          })}
        </Hint>
        <SaveError failed={failed} />
      </Group>
    </Section>
  );
}

export function DailyLimitSection() {
  const { t } = useI18n();
  const { settings } = useSettings();
  const { save, failed } = useSaveSetting();
  const { limits } = settings;

  return (
    <Section title={t('settings.dailyLimitTitle')}>
      <Group>
        <Stepper
          label={t('settings.dailyLimit')}
          unit={t('units.mgUnit')}
          value={limits.dailyMg}
          onChange={(v) => save('limits', { ...limits, dailyMg: v })}
          {...DAILY_LIMIT_RANGE}
          hideLabel
        />
        <Hint>{t('settings.dailyLimitHint', { mg: ADULT_LIMITS.dailyMg })}</Hint>
        <SaveError failed={failed} />
      </Group>
    </Section>
  );
}

type BedtimeEdge = 'bedtimeStart' | 'bedtimeEnd';

export function SleepSection() {
  const colors = useTheme();
  const { t, formatTime, is24Hour } = useI18n();
  const { settings } = useSettings();
  const { save, failed } = useSaveSetting();
  const now = useNow();
  const [editing, setEditing] = useState<BedtimeEdge | null>(null);
  const { sleep } = settings;
  const clock = (minutes: MinutesOfDay) => formatTime(atTimeOfDay(now, minutes));

  return (
    <Section title={t('settings.sleepTitle')}>
      <Group>
        <Field label={t('settings.bedtime')}>
          <View style={styles.timeRange}>
            <TimeButton
              label={clock(sleep.bedtimeStart)}
              description={t('settings.bedtimeStart', { time: clock(sleep.bedtimeStart) })}
              onPress={() => setEditing('bedtimeStart')}
            />
            <ThemedText color="textSecondary">–</ThemedText>
            <TimeButton
              label={clock(sleep.bedtimeEnd)}
              description={t('settings.bedtimeEnd', { time: clock(sleep.bedtimeEnd) })}
              onPress={() => setEditing('bedtimeEnd')}
            />
          </View>
        </Field>

        <View style={styles.group}>
          <Stepper
            label={t('settings.threshold')}
            unit={t('units.mgUnit')}
            value={sleep.thresholdMg}
            onChange={(v) => save('sleep', { ...sleep, thresholdMg: v })}
            {...SLEEP_THRESHOLD_LIMITS}
          />
          <Hint>{t('settings.thresholdHint', { mg: SLEEP_DEFAULTS.thresholdMg })}</Hint>
        </View>
        <SaveError failed={failed} />
      </Group>

      {editing ? (
        <DateTimePicker
          value={new Date(atTimeOfDay(now, sleep[editing]))}
          mode="time"
          is24Hour={is24Hour}
          accentColor={colors.primary}
          onValueChange={(_, date) => {
            setEditing(null);
            save('sleep', withBedtimeEdge(sleep, editing, date.getHours() * 60 + date.getMinutes()));
          }}
          onDismiss={() => setEditing(null)}
        />
      ) : null}
    </Section>
  );
}

function TimeButton({ label, description, onPress }: { label: string; description: string; onPress: () => void }) {
  const colors = useTheme();
  return (
    <Host matchContents seedColor={colors.primary}>
      <Button variant="outlined" onPress={onPress} modifiers={[semantics({ contentDescription: description })]}>
        <Row spacing={Spacing.two} alignment="center">
          <Icon name={CLOCK_ICON} size={18} />
          <Text>{label}</Text>
        </Row>
      </Button>
    </Host>
  );
}

export function FormatSection() {
  const colors = useTheme();
  const { t, phone, formatTime, formatDate } = useI18n();
  const { settings } = useSettings();
  const { save, failed } = useSaveSetting();
  const now = useNow();
  const sampleTime = atTimeOfDay(now, SAMPLE_TIME);

  const timeOptions: { label: string; value: TimeFormat }[] = [
    { value: 'system', label: t('settings.phoneSetting', { example: formatTime(sampleTime, phone.is24Hour) }) },
    { value: 'h24', label: t('settings.time24', { example: formatTime(sampleTime, true) }) },
    { value: 'h12', label: t('settings.time12', { example: formatTime(sampleTime, false) }) },
  ];
  const dateOptions: { label: string; value: DateFormat }[] = [
    { value: 'system', label: t('settings.phoneSetting', { example: formatDate(now, phone.dateOrder) }) },
    { value: 'dayFirst', label: t('settings.dayFirst', { example: formatDate(now, 'dayFirst') }) },
    { value: 'monthFirst', label: t('settings.monthFirst', { example: formatDate(now, 'monthFirst') }) },
  ];
  const languageOptions: { label: string; value: LanguageSetting }[] = [
    { value: 'system', label: t('settings.phoneSetting', { example: t(`languages.${phone.lang}`) }) },
    { value: 'en', label: t('languages.en') },
    { value: 'es', label: t('languages.es') },
  ];

  return (
    <Section title={t('settings.formatTitle')}>
      <Group>
        <Field label={t('settings.volumeUnit')}>
          <SegmentedControl
            values={[t('units.mlUnit'), t('units.flozUnit')]}
            selectedIndex={VOLUME_UNITS.indexOf(settings.volumeUnit)}
            onChange={(e) => save('volumeUnit', VOLUME_UNITS[e.nativeEvent.selectedSegmentIndex])}
            tintColor={colors.surfaceHigh}
          />
        </Field>

        <Field label={t('settings.timeFormat')}>
          <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
            <MenuPicker
              accessibilityLabel={t('settings.timeFormat')}
              options={timeOptions}
              selectedValue={settings.timeFormat}
              onValueChange={(v) => save('timeFormat', v)}
            />
          </Host>
        </Field>

        <Field label={t('settings.dateFormat')}>
          <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
            <MenuPicker
              accessibilityLabel={t('settings.dateFormat')}
              options={dateOptions}
              selectedValue={settings.dateFormat}
              onValueChange={(v) => save('dateFormat', v)}
            />
          </Host>
        </Field>

        <Field label={t('settings.language')}>
          <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
            <MenuPicker
              accessibilityLabel={t('settings.language')}
              options={languageOptions}
              selectedValue={settings.language}
              onValueChange={(v) => save('language', v)}
            />
          </Host>
        </Field>
        <SaveError failed={failed} />
      </Group>
    </Section>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  timeRange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
