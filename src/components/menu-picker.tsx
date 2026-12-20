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
import type { ImageSourcePropType } from 'react-native';

const CHECK_ICON = require('@/assets/icons/check.xml');
/** Compose's `MenuDefaults.LeadingIconSize`. */
const ITEM_ICON_SIZE = 20;
/** Material's text field icon size. */
const FIELD_ICON_SIZE = 24;
/** Keeps the menu's own color behind unselected items. */
const ITEM_COLORS = { containerColor: 'transparent' };

export type MenuPickerOption<T extends string | number> = {
  label: string;
  value: T;
  /** Shown left of the label, in the menu and in the field when selected. */
  icon?: ImageSourcePropType;
};

export type MenuPickerProps<T extends string | number> = {
  options: readonly MenuPickerOption<T>[];
  selectedValue: T;
  onValueChange: (value: T) => void;
  accessibilityLabel?: string;
};

/**
 * A Material 3 dropdown that fills the width of its Host. Same look as the `Picker` from
 * `@expo/ui` (menu appearance), which sizes to its content and takes no modifiers.
 * The selected item is checked: on the left, or on the right when options have icons.
 * Render it inside a `Host`.
 */
export function MenuPicker<T extends string | number>({
  options,
  selectedValue,
  onValueChange,
  accessibilityLabel,
}: MenuPickerProps<T>) {
  const [expanded, setExpanded] = useState(false);
  // The menu's items are native views even while it is closed: mount them on first open, so the
  // screen holding the picker opens fast. They stay mounted after, for the menu's exit animation.
  const [opened, setOpened] = useState(false);
  const [visible, setVisible] = useState(false);
  const field = useRef<TextFieldRef>(null);
  const selected = options.find((o) => o.value === selectedValue);
  const selectedLabel = selected?.label ?? '';

  // The anchor field is uncontrolled: set its text once it is on screen and on every change.
  useEffect(() => {
    if (visible) field.current?.setText(selectedLabel);
  }, [selectedLabel, visible]);

  const setOpen = (open: boolean) => {
    if (open) setOpened(true);
    setExpanded(open);
  };

  return (
    <ExposedDropdownMenuBox expanded={expanded} onExpandedChange={setOpen} modifiers={[fillMaxWidth()]}>
      <TextField
        ref={field}
        readOnly
        modifiers={[
          menuAnchor(),
          fillMaxWidth(),
          onVisibilityChanged(setVisible),
          ...(accessibilityLabel ? [semantics({ contentDescription: accessibilityLabel })] : []),
        ]}>
        {selected?.icon ? (
          <TextField.LeadingIcon>
            <Icon source={selected.icon} size={FIELD_ICON_SIZE} />
          </TextField.LeadingIcon>
        ) : null}
      </TextField>
      <ExposedDropdownMenu expanded={expanded} onDismissRequest={() => setExpanded(false)}>
        {(opened ? options : []).map((o) => {
          const isSelected = o.value === selectedValue;
          const check = <Icon source={CHECK_ICON} size={ITEM_ICON_SIZE} />;
          const icon = o.icon ? <Icon source={o.icon} size={ITEM_ICON_SIZE} /> : null;
          return (
            <SelectableDropdownMenuItem
              key={String(o.value)}
              selected={isSelected}
              colors={ITEM_COLORS}
              onClick={() => {
                onValueChange(o.value);
                setExpanded(false);
              }}>
              <SelectableDropdownMenuItem.Text>
                <Text>{o.label}</Text>
              </SelectableDropdownMenuItem.Text>
              {/* One leading slot per item: the slot for its current state. */}
              {icon && isSelected ? (
                <>
                  <SelectableDropdownMenuItem.SelectedLeadingIcon>{icon}</SelectableDropdownMenuItem.SelectedLeadingIcon>
                  <SelectableDropdownMenuItem.TrailingContent>{check}</SelectableDropdownMenuItem.TrailingContent>
                </>
              ) : icon ? (
                <SelectableDropdownMenuItem.LeadingIcon>{icon}</SelectableDropdownMenuItem.LeadingIcon>
              ) : (
                <SelectableDropdownMenuItem.SelectedLeadingIcon>{check}</SelectableDropdownMenuItem.SelectedLeadingIcon>
              )}
            </SelectableDropdownMenuItem>
          );
        })}
      </ExposedDropdownMenu>
    </ExposedDropdownMenuBox>
  );
}
