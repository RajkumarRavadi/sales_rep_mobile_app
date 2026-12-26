import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from '@/lib/useKeyboardVisible';
import { size, space } from '@/theme';

/** The row that takes the place of the menu: back or close, and the main action or search. */
export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const paddingBottom = keyboardVisible ? space.xl : Math.max(space.xl, insets.bottom);
  return <View style={[styles.bar, { paddingBottom }]}>{children}</View>;
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingTop: space.sm,
    paddingHorizontal: space.xl,
  },
});
