import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

/** Orange line for a problem that does not stop the screen from working. */
export function Notice({ text }: { text: string }) {
  return (
    <View accessibilityRole="alert" style={styles.notice}>
      <Icon name="warning" size={18} color={colors.orange} />
      <Text variant="detailStrong" color={colors.orange} style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 40,
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: 20,
    backgroundColor: colors.lightOrange,
  },
  text: { flex: 1 },
});
