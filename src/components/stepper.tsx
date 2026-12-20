import { Button, Host, Row, TextInput, useNativeState } from '@expo/ui';
// Android-only app: Compose modifiers are safe to pass to universal components.
import { semantics } from '@expo/ui/jetpack-compose/modifiers';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';

import { ThemedText } from './themed-text';

export type StepperProps = {
  label: string;
  /** Unit shown after the number, e.g. "g". */
  unit: string;
  value: number;
  onChange: (value: number) => void;
  step: number;
  min: number;
  max: number;
  /** Decimals shown and kept. */
  decimals?: number;
  /** Hides the "label (unit)" line above the field; the label is still read by screen readers. */
  hideLabel?: boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Accepts "12", "12.5" and "12,5"; null for anything else. */
export function parseNumber(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(normalized)) return null;
  return Number(normalized);
}

/** − [ value ] unit + ; the number is also editable with the keyboard. */
export function Stepper({
  label,
  unit,
  value,
  onChange,
  step,
  min,
  max,
  decimals = 0,
  hideLabel = false,
}: StepperProps) {
  const colors = useTheme();
  const { t } = useI18n();
  const factor = 10 ** decimals;
  const round = (v: number) => Math.round(v * factor) / factor;
  const format = (v: number) => String(round(v));
  const text = useNativeState(format(value));

  // Keep the field in step when the value changes from outside (buttons, method defaults).
  useEffect(() => {
    if (parseNumber(text.get()) !== value) text.set(String(Math.round(value * factor) / factor));
  }, [value, text, factor]);

  const commit = (v: number) => onChange(clamp(round(v), min, max));

  return (
    <View style={styles.root}>
      {hideLabel ? null : (
        <ThemedText type="label" color="textSecondary">
          {`${label} (${unit})`}
        </ThemedText>
      )}
      <Host matchContents={{ vertical: true }} seedColor={colors.primary}>
        <Row spacing={Spacing.two} alignment="center">
          <Button
            variant="outlined"
            label="−"
            disabled={value <= min}
            onPress={() => commit(value - step)}
            modifiers={[semantics({ contentDescription: t('stepper.decrease', { label }) })]}
          />
          <TextInput
            value={text}
            keyboardType="decimal-pad"
            textAlign="center"
            accessibilityLabel={`${label} (${unit})`}
            onChangeText={(s) => {
              const n = parseNumber(s);
              // Below the minimum the user may still be typing ("4" on the way to "40"): wait for more.
              if (n != null && n >= min) commit(n);
            }}
            onBlur={() => text.set(format(value))}
            cursorColor={colors.primary}
            textStyle={{ ...Type.subtitle, fontWeight: '600', color: colors.text }}
            style={{
              width: 96,
              paddingVertical: Spacing.two,
              borderWidth: 1,
              borderColor: colors.outline,
              borderRadius: Radius.small,
            }}
          />
          <Button
            variant="outlined"
            label="+"
            disabled={value >= max}
            onPress={() => commit(value + step)}
            modifiers={[semantics({ contentDescription: t('stepper.increase', { label }) })]}
          />
        </Row>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.one,
  },
});
