import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { colors, size, space } from '@/theme';

import { Text } from './Text';

type Props<T extends string> = { tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void };

/** Text tabs with a blue line under the chosen one. Scrolls sideways if they do not fit. */
export function UnderlineTabs<T extends string>({ tabs, value, onChange }: Props<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <View accessibilityRole="tablist" style={styles.row}>
        {tabs.map((tab) => {
          const on = tab.id === value;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(tab.id)}
              style={styles.tab}
            >
              <View style={[styles.label, on && styles.on]}>
                <Text variant="control" color={on ? colors.blue : colors.grey}>
                  {tab.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 22, paddingHorizontal: space.xs },
  tab: { minHeight: size.touch, justifyContent: 'center' },
  label: { paddingVertical: 5, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  on: { borderBottomColor: colors.blue },
});
