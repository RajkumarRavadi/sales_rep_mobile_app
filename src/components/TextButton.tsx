import { Pressable, StyleSheet } from 'react-native';

import { colors, size } from '@/theme';

import { Text } from './Text';

type Props = { label: string; onPress: () => void; color?: string; disabled?: boolean };

/** Blue words that act as a button, with a full 44 px touch area. */
export function TextButton({ label, onPress, color = colors.blue, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.faded]}
    >
      <Text variant="control" color={color}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: size.touch, justifyContent: 'center', paddingHorizontal: 10 },
  faded: { opacity: 0.6 },
});
