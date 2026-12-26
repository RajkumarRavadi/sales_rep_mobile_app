import { memo } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { fileSource } from '@/lib/api';
import { formatCount, formatMoney, plural } from '@/lib/format';
import { colors, radius, size, space } from '@/theme';

import type { Customer } from './useCustomers';

function lastOrder(days: number | null) {
  if (days === null) return { text: 'Never', spoken: 'Never ordered' };
  if (days === 0) return { text: 'Today', spoken: 'Last order today' };
  const text = plural(days, 'day');
  return { text, spoken: `Last order ${text} ago` };
}

function call(number: string) {
  Linking.openURL(`tel:${number.replace(/[^\d+]/g, '')}`).catch(() =>
    Alert.alert('This device cannot make calls', number),
  );
}

type Props = {
  customer: Customer;
  first: boolean;
  last: boolean;
  /** Leave out until the customer and order screens are built. */
  onOpen?: (customer: Customer) => void;
  onOrder?: (customer: Customer) => void;
};

export const CustomerRow = memo(function CustomerRow({ customer, first, last, onOpen, onOrder }: Props) {
  const { customer_name: name, mobile_no: mobile, overdue_amount: overdue } = customer;
  const ordered = lastOrder(customer.days_since_last_order);
  const orders = customer.orders_last_30_days;
  const owes = overdue > 0 ? formatMoney(overdue) : null;
  const spoken = [name, ordered.spoken, `${plural(orders, 'order')} in the last 30 days`, owes && `${owes} overdue`]
    .filter(Boolean)
    .join(', ');

  return (
    // Not one accessible block, so a screen reader can still reach the two buttons.
    <Pressable
      accessible={false}
      disabled={!onOpen}
      onPress={() => onOpen?.(customer)}
      style={[styles.card, first && styles.firstCard, last && styles.lastCard]}
    >
      <View style={[styles.row, !first && styles.line]}>
        <Avatar name={name} source={fileSource(customer.image)} />
        <View accessible accessibilityLabel={spoken} accessibilityRole={onOpen && 'button'} style={styles.info}>
          <Text variant="row" numberOfLines={2}>
            {name}
          </Text>
          <View style={styles.facts}>
            <Fact icon="clock" text={ordered.text} />
            <Fact icon="cart" text={formatCount(orders)} />
          </View>
          {owes && (
            <View style={styles.overdue}>
              <Icon name="warning" size={16} color={colors.orange} />
              <Text variant="detailStrong" color={colors.orange}>
                {owes}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.actions}>
          {mobile && <RowAction icon="phone" label={`Call ${name}`} onPress={() => call(mobile)} />}
          <RowAction
            icon="cartAdd"
            label={`New order for ${name}`}
            onPress={onOrder && (() => onOrder(customer))}
            blue
          />
        </View>
      </View>
    </Pressable>
  );
});

function Fact({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={16} color={colors.grey} />
      <Text variant="detail" color={colors.grey}>
        {text}
      </Text>
    </View>
  );
}

type RowActionProps = { icon: IconName; label: string; onPress?: () => void; blue?: boolean };

function RowAction({ icon, label, onPress, blue }: RowActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
    >
      <View style={[styles.circle, { backgroundColor: blue ? colors.lightBlue : colors.mist }]}>
        <Icon name={icon} size={20} color={blue ? colors.blue : colors.black} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Rows are drawn one by one while scrolling, so together they make up the card.
  card: { backgroundColor: colors.white, paddingHorizontal: space.xl },
  firstCard: { paddingTop: 2, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  lastCard: { paddingBottom: 2, borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    paddingVertical: space.lg,
    borderTopWidth: 1,
    borderTopColor: 'transparent',
  },
  line: { borderTopColor: colors.rowLine },
  info: { flex: 1, minWidth: 0 },
  facts: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 5 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  overdue: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  actions: { flexDirection: 'row', marginRight: -4 },
  touch: { width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 36, height: 36, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
