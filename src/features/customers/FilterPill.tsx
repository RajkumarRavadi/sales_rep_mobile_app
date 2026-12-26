import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { colors, radius, shadows, size } from '@/theme';

import type { CustomerFilters } from './useCustomers';

type Props = {
  list: CustomerFilters['list'];
  overdue: boolean;
  onList: (list: CustomerFilters['list']) => void;
  onOverdue: () => void;
  onSearch: () => void;
};

/** Floats above the bottom menu, over a fade that lets the list slide under it. */
export function FilterPill({ list, overdue, onList, onOverdue, onSearch }: Props) {
  const tab = (id: CustomerFilters['list'], label: string, spoken: string, width: number) => {
    const on = list === id;
    return (
      <Segment label={spoken} selected={on} width={width} fill={on ? colors.lightBlue : undefined} onPress={() => onList(id)}>
        <Text variant="control" color={on ? colors.blue : colors.grey} maxFontSizeMultiplier={1.2}>
          {label}
        </Text>
      </Segment>
    );
  };

  return (
    <View style={styles.anchor} pointerEvents="box-none">
      <LinearGradient
        colors={[colors.mistClear, colors.mist]}
        locations={[0, 0.6]}
        pointerEvents="none"
        style={styles.fade}
      />
      <View style={styles.place} pointerEvents="box-none">
        <View style={styles.pill}>
          {tab('mine', 'Mine', 'My customers', 56)}
          {tab('all', 'All', 'All customers', 48)}
          <View style={styles.divider} />
          <Segment
            label="Overdue only"
            selected={overdue}
            width={40}
            fill={overdue ? colors.blue : undefined}
            onPress={onOverdue}
          >
            <Icon name="warning" size={20} color={overdue ? colors.white : colors.orange} />
          </Segment>
          <Segment label="Search customers" width={40} onPress={onSearch}>
            <Icon name="search" size={20} color={colors.black} />
          </Segment>
        </View>
      </View>
    </View>
  );
}

type SegmentProps = {
  label: string;
  width: number;
  onPress: () => void;
  selected?: boolean;
  fill?: string;
  children: ReactNode;
};

function Segment({ label, width, onPress, selected, fill, children }: SegmentProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={[styles.segment, { width: width + 4 }]}
    >
      <View style={[styles.segmentFill, { width, backgroundColor: fill }]}>{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 76 },
  fade: { ...StyleSheet.absoluteFill },
  place: { position: 'absolute', left: 0, right: 0, bottom: 10, alignItems: 'center' },
  pill: {
    height: size.touch,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderRadius: radius.round,
    backgroundColor: colors.white,
    boxShadow: shadows.floating,
  },
  segment: { height: size.touch, alignItems: 'center', justifyContent: 'center' },
  segmentFill: { height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  divider: { width: 1, height: 20, marginHorizontal: 6, backgroundColor: colors.divider },
});
