import { Button, Host, Icon, Row, Switch, Text } from '@expo/ui';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { Stack, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BREW_METHOD_ICONS } from '@/components/brew-method-icons';
import { MenuPicker } from '@/components/menu-picker';
import { Stepper } from '@/components/stepper';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { BREW_YIELD_MG_PER_G, type BrewMethod, brewRatio } from '@/domain/drinks/home-brew';
import { isOverSingleDose } from '@/domain/limits';
import { startOfLocalDay } from '@/domain/time-of-day';
import { flozToMl, mlToFloz } from '@/domain/units';
import { useNow } from '@/hooks/use-now';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { insertDrink } from '@/storage/drinks-repo';

import {
  FORM_LIMITS,
  type HomeBrewForm,
  asksDrunk,
  drunkMlOf,
  estimateForm,
  fractionDrunkOf,
  initialHomeBrewForm,
  isFormValid,
  toDrinkRecord,
  withDate,
  withDrunkMl,
  withMethod,
  withTime,
  withWaterMl,
} from './home-brew-form';
import { QuickAdd } from './quick-add';

/** Quick add is hidden for now; flip to bring it back above the form. */
const SHOW_QUICK_ADD = false;

const CALENDAR_ICON = require('@/assets/icons/calendar_today.xml');
const CLOCK_ICON = require('@/assets/icons/schedule.xml');

const METHODS = Object.keys(BREW_YIELD_MG_PER_G) as BrewMethod[];
const SPECIES = ['arabica', 'robusta'] as const;

/** After saving, return to the Today tab. */
const goToToday = () => router.dismissTo('/');

export function LogDrinkScreen() {
  const db = useSQLiteContext();
  const colors = useTheme();
  const { t, locale, is24Hour, formatDate, formatTime } = useI18n();
  const { settings } = useSettings();
  const now = useNow();

  const [form, setForm] = useState<HomeBrewForm>(() => initialHomeBrewForm(Date.now()));
  const [picker, setPicker] = useState<'date' | 'time' | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const set = <K extends keyof HomeBrewForm>(key: K, value: HomeBrewForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const estimate = estimateForm(form);
  const valid = isFormValid(form);
  const ratio = brewRatio(form.grams, form.waterMl);
  const fmt1 = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const useFloz = settings.volumeUnit === 'floz';
  const toFloz1 = (ml: number) => Math.round(mlToFloz(ml) * 10) / 10;
  const isToday = startOfLocalDay(form.startedAt) === startOfLocalDay(now);

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await insertDrink(db, toDrinkRecord(form));
      goToToday();
    } catch {
      setSaveFailed(true);
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('log.title') }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {SHOW_QUICK_ADD ? <QuickAdd onLogged={goToToday} /> : null}

        <View style={styles.field}>
          <ThemedText type="label" color="textSecondary">
            {t('log.method')}
          </ThemedText>
          <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
            <MenuPicker
              accessibilityLabel={t('log.method')}
              options={METHODS.map((m) => ({ label: t(`brewMethods.${m}`), value: m, icon: BREW_METHOD_ICONS[m] }))}
              selectedValue={form.method}
              onValueChange={(m) => setForm((f) => withMethod(f, m))}
            />
          </Host>
        </View>

        <View style={styles.field}>
          <ThemedText type="label" color="textSecondary">
            {t('log.beans')}
          </ThemedText>
          <SegmentedControl
            values={SPECIES.map((s) => t(`log.${s}`))}
            selectedIndex={SPECIES.indexOf(form.species)}
            onChange={(e) => set('species', SPECIES[e.nativeEvent.selectedSegmentIndex])}
            tintColor={colors.surfaceHigh}
          />
          <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
            <Switch label={t('log.decaf')} value={form.decaf} onValueChange={(v) => set('decaf', v)} />
          </Host>
        </View>

        <Stepper
          label={t('log.coffee')}
          unit={t('units.g')}
          value={form.grams}
          onChange={(v) => set('grams', v)}
          {...FORM_LIMITS.grams}
        />

        <View style={styles.field}>
          {useFloz ? (
            <Stepper
              label={t('log.water')}
              unit={t('units.flozUnit')}
              value={toFloz1(form.waterMl)}
              onChange={(v) => setForm((f) => withWaterMl(f, flozToMl(v)))}
              step={FORM_LIMITS.waterFloz.step}
              min={0}
              max={Math.floor(mlToFloz(FORM_LIMITS.waterMl.max))}
              decimals={1}
            />
          ) : (
            <Stepper
              label={t('log.water')}
              unit={t('units.mlUnit')}
              value={form.waterMl}
              onChange={(v) => setForm((f) => withWaterMl(f, v))}
              {...FORM_LIMITS.waterMl}
            />
          )}
          {ratio != null ? (
            <ThemedText type="caption" color="textSecondary">
              {t('log.ratio', { ratio: fmt1(ratio) })}
            </ThemedText>
          ) : null}
        </View>

        {asksDrunk(form) ? (
          <View style={styles.field}>
            {useFloz ? (
              <Stepper
                label={t('log.drunk')}
                unit={t('units.flozUnit')}
                value={toFloz1(drunkMlOf(form))}
                onChange={(v) => setForm((f) => withDrunkMl(f, flozToMl(v)))}
                step={FORM_LIMITS.drunkFloz.step}
                min={FORM_LIMITS.drunkFloz.min}
                max={toFloz1(form.waterMl)}
                decimals={1}
              />
            ) : (
              <Stepper
                label={t('log.drunk')}
                unit={t('units.mlUnit')}
                value={drunkMlOf(form)}
                onChange={(v) => setForm((f) => withDrunkMl(f, v))}
                step={FORM_LIMITS.drunkMl.step}
                min={FORM_LIMITS.drunkMl.min}
                max={form.waterMl}
              />
            )}
            <ThemedText type="caption" color="textSecondary">
              {t('log.drunkShare', { percent: Math.round(fractionDrunkOf(form) * 100) })}
            </ThemedText>
          </View>
        ) : null}

        <View style={styles.field}>
          <ThemedText type="label" color="textSecondary">
            {t('log.when')}
          </ThemedText>
          <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
            <Row spacing={Spacing.two}>
              <Button variant="outlined" onPress={() => setPicker('date')}>
                <Row spacing={Spacing.two} alignment="center">
                  <Icon name={CALENDAR_ICON} size={18} />
                  <Text>{isToday ? t('log.today') : formatDate(form.startedAt)}</Text>
                </Row>
              </Button>
              <Button variant="outlined" onPress={() => setPicker('time')}>
                <Row spacing={Spacing.two} alignment="center">
                  <Icon name={CLOCK_ICON} size={18} />
                  <Text>{formatTime(form.startedAt)}</Text>
                </Row>
              </Button>
            </Row>
          </Host>
        </View>

        <View style={styles.field}>
          <Stepper
            label={t('log.duration')}
            unit={t('units.min')}
            value={form.durationMin}
            onChange={(v) => set('durationMin', v)}
            {...FORM_LIMITS.durationMin}
          />
          <ThemedText type="caption" color="textSecondary">
            {t('log.durationHint')}
          </ThemedText>
        </View>
      </ScrollView>

      <ThemedView background="surface" style={[styles.footer, { borderTopColor: colors.outline }]}>
        <View style={styles.estimate}>
          <ThemedText type="label" color="textSecondary">
            {t('log.estimate')}
          </ThemedText>
          <ThemedText type="subtitle">
            {t('units.mgRange', {
              mg: Math.round(estimate.mg),
              low: Math.round(estimate.lowMg),
              high: Math.round(estimate.highMg),
            })}
          </ThemedText>
          {isOverSingleDose(estimate.mg, settings.limits) ? (
            <ThemedText type="caption" color="warning">
              {t('log.singleDoseWarning', { mg: settings.limits.singleDoseMg })}
            </ThemedText>
          ) : null}
          {!valid ? (
            <ThemedText type="caption" color="danger">
              {t('log.invalid')}
            </ThemedText>
          ) : null}
          {saveFailed ? (
            <ThemedText type="caption" color="danger">
              {t('log.saveFailed')}
            </ThemedText>
          ) : null}
        </View>
        <Host matchContents seedColor={colors.primary}>
          <Button label={t('log.save')} disabled={!valid || saving} onPress={save} />
        </Host>
      </ThemedView>

      {picker ? (
        <DateTimePicker
          value={new Date(form.startedAt)}
          mode={picker}
          is24Hour={is24Hour}
          maximumDate={picker === 'date' ? new Date(now) : undefined}
          accentColor={colors.primary}
          onChange={(event, date) => {
            setPicker(null);
            if (event.type !== 'set' || !date) return;
            set('startedAt', picker === 'date' ? withDate(form.startedAt, date) : withTime(form.startedAt, date));
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  field: { gap: Spacing.two },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: Radius.medium,
    borderTopRightRadius: Radius.medium,
  },
  estimate: { flex: 1, gap: Spacing.half },
});
