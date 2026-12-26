import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconTile } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { ResultLayout } from '@/features/results/ResultLayout';
import { formatDay, formatMoney, plural } from '@/lib/format';
import { colors, space } from '@/theme';

import { setActiveCustomer } from './cartState';
import { useMyCarts } from './useCart';

/** Open carts across customers: pick one to carry on with the order. */
export function CartsScreen() {
  const query = useMyCarts();
  return (
    <ResultLayout title="Open carts" subtitle="Orders you started" query={query}>
      {(data) =>
        data.data.length === 0 ? (
          <Card style={styles.none}>
            <Text variant="detail" color={colors.grey}>
              No open carts. Start one from a customer with Take order.
            </Text>
          </Card>
        ) : (
          <Card style={styles.list}>
            {data.data.map((cart, index) => (
              <Pressable
                key={cart.cart}
                accessibilityRole="button"
                onPress={() => {
                  setActiveCustomer({ id: cart.customer, name: cart.customer_name });
                  router.push({ pathname: '/cart', params: { customer: cart.customer, name: cart.customer_name } });
                }}
                style={({ pressed }) => [styles.row, index > 0 && styles.border, pressed && styles.pressed]}
              >
                <IconTile icon="cart" />
                <View style={styles.text}>
                  <Text variant="row" numberOfLines={1}>
                    {cart.customer_name}
                  </Text>
                  <Text variant="detail" color={colors.grey}>
                    {plural(cart.count, 'item')} · {formatDay(cart.updated_on)}
                  </Text>
                </View>
                <Text variant="button">{formatMoney(cart.amount)}</Text>
              </Pressable>
            ))}
          </Card>
        )
      }
    </ResultLayout>
  );
}

const styles = StyleSheet.create({
  none: { padding: space.xl },
  list: { paddingHorizontal: space.xl, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  border: { borderTopWidth: 1, borderTopColor: colors.rowLine },
  text: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.6 },
});
