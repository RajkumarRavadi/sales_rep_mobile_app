import { Text as NativeText, type TextProps, StyleSheet } from 'react-native';

import { colors, type as typeScale } from '@/theme';

type Props = TextProps & {
  variant?: keyof typeof typeScale;
  color?: string;
};

export function Text({ variant = 'body', color = colors.black, style, ...rest }: Props) {
  return <NativeText {...rest} style={[styles.base, typeScale[variant], { color }, style]} />;
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
});
