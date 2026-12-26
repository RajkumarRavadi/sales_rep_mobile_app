import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, size } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  /** `main` fills the row in blue; `second` is light blue and as wide as its label; `light` is white on blue. */
  kind?: 'main' | 'second' | 'light';
  disabled?: boolean;
};

export function Button({ label, onPress, icon, kind = 'main', disabled }: ButtonProps) {
  const ink = kind === 'main' ? colors.white : colors.blue;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        (pressed || disabled) && styles.faded,
      ]}
    >
      {icon && <Icon name={icon} color={ink} />}
      <Text variant="button" color={ink}>
        {label}
      </Text>
    </Pressable>
  );
}

type RoundButtonProps = {
  icon: IconName;
  accessibilityLabel: string;
  /** Leave out while the screen it opens is not built yet. */
  onPress?: () => void;
};

/** White 52 px circle: back, close, add. */
export function RoundButton({ icon, accessibilityLabel, onPress }: RoundButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.round, pressed && styles.faded]}
    >
      <Icon name={icon} color={colors.black} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.button,
    borderRadius: radius.round,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  main: { flex: 1, paddingHorizontal: 12, backgroundColor: colors.blue },
  second: { paddingHorizontal: 16, backgroundColor: colors.lightBlue },
  light: { flex: 1, paddingHorizontal: 20, backgroundColor: colors.white },
  round: {
    width: size.button,
    height: size.button,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  faded: { opacity: 0.6 },
});
