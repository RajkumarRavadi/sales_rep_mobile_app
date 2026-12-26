import { type DimensionValue, StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme';

import { Card } from './Card';

type BoneProps = { width: DimensionValue; height: number; radius?: number };

/** One grey block standing in for text or a picture. */
export function Bone({ width, height, radius = 8 }: BoneProps) {
  return <View style={{ width, height, borderRadius: radius, backgroundColor: colors.bone }} />;
}

const nameWidths: DimensionValue[] = ['80%', '65%', '75%', '60%', '82%', '70%', '64%'];

/** Grey rows shown while a list loads. */
export function LoadingRows() {
  return (
    <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={styles.rows}>
      {nameWidths.map((width) => (
        <Card key={String(width)} style={styles.row}>
          <Bone width={48} height={48} radius={16} />
          <View style={styles.text}>
            <Bone width={width} height={16} />
            <Bone width="50%" height={12} />
          </View>
          <Bone width={56} height={16} />
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: space.md },
  row: { padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, gap: space.sm },
});
