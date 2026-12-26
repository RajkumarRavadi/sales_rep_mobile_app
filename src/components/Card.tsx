import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radius } from '@/theme';

/** White block with 24 px corners. */
export function Card({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.card, style]} />;
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.card },
});
