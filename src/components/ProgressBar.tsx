import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

type Props = {
  /** 0 to 1; more than 1 shows full. */
  value: number;
  /** Where the plan says you should be by today, 0 to 1: a black line on the bar. */
  marker?: number | null;
  color?: string;
  height?: number;
  label: string;
};

export function ProgressBar({ value, marker, color = colors.blue, height = 10, label }: Props) {
  const fill = Math.max(Math.min(value, 1), 0);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fill * 100) }}
      style={[styles.track, { height, borderRadius: height / 2 }]}
    >
      <View style={{ width: `${fill * 100}%`, height, borderRadius: height / 2, backgroundColor: color }} />
      {marker != null && marker > 0 && marker < 1 ? (
        <View style={[styles.marker, { left: `${marker * 100}%`, height: height + 8 }]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', backgroundColor: colors.menuLine, justifyContent: 'center' },
  marker: { position: 'absolute', top: -4, width: 2, marginLeft: -1, borderRadius: 1, backgroundColor: colors.black },
});
