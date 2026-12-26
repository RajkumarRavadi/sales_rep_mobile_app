import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, size } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type MenuKey = 'home' | 'route' | 'order' | 'customers' | 'items';

/** Give an entry its `href` when its screen is built. Until then it shows but does nothing. */
const entries: { key: MenuKey; label: string; icon: IconName; href?: Href }[] = [
  { key: 'home', label: 'Home', icon: 'home', href: '/home' },
  { key: 'route', label: 'Route', icon: 'route' },
  { key: 'order', label: 'New order', icon: 'plus' },
  { key: 'customers', label: 'Customers', icon: 'customers', href: '/customers' },
  { key: 'items', label: 'Items', icon: 'items', href: '/items' },
];

export function BottomMenu({ current }: { current: MenuKey }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(12, insets.bottom) }]}>
      <View accessibilityRole="tablist" style={styles.row}>
        {entries.map(({ key, label, icon, href }) => {
          const selected = key === current;
          const ink = selected ? colors.blue : colors.grey;
          return (
            <Pressable
              key={key}
              accessibilityRole={key === 'order' ? 'button' : 'tab'}
              accessibilityLabel={label}
              accessibilityState={{ selected, disabled: !href }}
              disabled={!href || selected}
              onPress={() => href && router.navigate(href)}
              style={styles.entry}
            >
              {key === 'order' ? (
                <View style={styles.order}>
                  <Icon name={icon} color={colors.white} />
                </View>
              ) : (
                <>
                  <Icon name={icon} color={ink} />
                  <Text
                    variant={selected ? 'labelStrong' : 'label'}
                    color={ink}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.2}
                  >
                    {label}
                  </Text>
                </>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: size.menu,
    paddingTop: 4,
    paddingHorizontal: 8,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.menuLine,
  },
  row: {
    height: 55,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    flexDirection: 'row',
  },
  entry: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  order: {
    width: 48,
    height: 48,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blue,
  },
});
