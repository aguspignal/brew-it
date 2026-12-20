import {
  ExposedDropdownMenu,
  ExposedDropdownMenuBox,
  Icon,
  SelectableDropdownMenuItem,
  Text,
  TextField,
  type TextFieldRef,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth, menuAnchor, onVisibilityChanged, semantics } from '@expo/ui/jetpack-compose/modifiers';
import { useEffect, useRef, useState } from 'react';

const CHECK_ICON = require('@/assets/icons/check.xml');
/** Compose's `MenuDefaults.LeadingIconSize`. */
const ITEM_ICON_SIZE = 20;
/** Keeps the menu's own color behind unselected items. */
const ITEM_COLORS = { containerColor: 'transparent' };

export type MenuPickerProps<T extends string | number> = {
  options: readonly { label: string; value: T }[];
  selectedValue: T;
  onValueChange: (value: T) => void;
  accessibilityLabel?: string;
};

/**
 * A Material 3 dropdown that fills the width of its Host. Same look as the `Picker` from
 * `@expo/ui` (menu appearance), which sizes to its content and takes no modifiers.
 * Render it inside a `Host`.
 */
export function MenuPicker<T extends string | number>({
  options,
  selectedValue,
  onValueChange,
  accessibilityLabel,
}: MenuPickerProps<T>) {
  const [expanded, setExpanded] = useState(false);
  const [visible, setVisible] = useState(false);
  const field = useRef<TextFieldRef>(null);
  const selectedLabel = options.find((o) => o.value === selectedValue)?.label ?? '';

  // The anchor field is uncontrolled: set its text once it is on screen and on every change.
  useEffect(() => {
    if (visible) field.current?.setText(selectedLabel);
  }, [selectedLabel, visible]);

  return (
    <ExposedDropdownMenuBox expanded={expanded} onExpandedChange={setExpanded} modifiers={[fillMaxWidth()]}>
      <TextField
        ref={field}
        readOnly
        modifiers={[
          menuAnchor(),
          fillMaxWidth(),
          onVisibilityChanged(setVisible),
          ...(accessibilityLabel ? [semantics({ contentDescription: accessibilityLabel })] : []),
        ]}
      />
      <ExposedDropdownMenu expanded={expanded} onDismissRequest={() => setExpanded(false)}>
        {options.map((o) => (
          <SelectableDropdownMenuItem
            key={String(o.value)}
            selected={o.value === selectedValue}
            colors={ITEM_COLORS}
            onClick={() => {
              onValueChange(o.value);
              setExpanded(false);
            }}>
            <SelectableDropdownMenuItem.Text>
              <Text>{o.label}</Text>
            </SelectableDropdownMenuItem.Text>
            <SelectableDropdownMenuItem.SelectedLeadingIcon>
              <Icon source={CHECK_ICON} size={ITEM_ICON_SIZE} />
            </SelectableDropdownMenuItem.SelectedLeadingIcon>
          </SelectableDropdownMenuItem>
        ))}
      </ExposedDropdownMenu>
    </ExposedDropdownMenuBox>
  );
}
