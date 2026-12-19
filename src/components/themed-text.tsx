import { Text, type TextProps } from 'react-native';

import { type ThemeColor, Type, type TypeVariant } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: TypeVariant;
  color?: ThemeColor;
};

export function ThemedText({ style, type = 'body', color = 'text', ...rest }: ThemedTextProps) {
  const theme = useTheme();
  return <Text style={[Type[type], { color: theme[color] }, style]} {...rest} />;
}
