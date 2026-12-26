import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { formatMoney } from '@/lib/format';
import { colors, size, space } from '@/theme';

/** After placing: what was made, and the way to it. */
export function PlacedScreen() {
  const insets = useSafeAreaInsets();
  const { doctype = '', name = '', amount = '0', customer = '' } = useLocalSearchParams<{
    doctype: string;
    name: string;
    amount: string;
    customer: string;
  }>();
  const order = doctype === 'Sales Order';
  const open = () => router.replace({ pathname: '/transaction/[doctype]/[name]', params: { doctype, name } });

  return (
    <View style={[styles.screen, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}>
      <View style={styles.body}>
        <View style={styles.check}>
          <Icon name="check" size={48} color={colors.white} />
        </View>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {order ? 'Order placed' : 'Quote saved'}
        </Text>
        <Text variant="title" style={styles.center}>
          {formatMoney(Number(amount) || 0)}
        </Text>
        <Text variant="body" color={colors.grey} style={styles.center}>
          {order
            ? `${name} for ${customer} is waiting for the office to review it.`
            : `Quotation ${name} for ${customer} is saved as a draft.`}
        </Text>
      </View>
      <BottomBar>
        <Button kind="second" label="Done" onPress={() => router.replace('/home')} />
        <Button icon="document" label={order ? 'Open order' : 'Open quote'} onPress={open} />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, paddingHorizontal: space.xxl },
  check: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  center: { textAlign: 'center' },
});
