import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import type { ItemRow, Unit } from '@/features/items/useItems';
import { formatCount, formatMoney, plural } from '@/lib/format';
import { colors, radius, size, space } from '@/theme';

import { changeLine, qtyInCart, setActiveCustomer, useActiveCustomer, useCartSaving } from './cartState';
import { useCart } from './useCart';

export const qtyText = (n: number) => (Number.isInteger(n) ? formatCount(n) : String(Math.round(n * 1000) / 1000));

type StepperProps = { qty: number; onChange: (qty: number) => void; label: string; compact?: boolean; wide?: boolean };

/** − qty + in a light blue pill; "Add" when the quantity is 0. */
export function Stepper({ qty, onChange, label, compact, wide }: StepperProps) {
  if (qty <= 0) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${label}`}
        onPress={() => onChange(1)}
        hitSlop={6}
        style={({ pressed }) => [styles.add, compact && styles.addCompact, wide && styles.wide, pressed && styles.pressed]}
      >
        <Icon name="plus" size={20} color={colors.blue} />
        <Text variant="button" color={colors.blue}>
          Add
        </Text>
      </Pressable>
    );
  }
  return (
    <View accessibilityLabel={`${label}: ${qtyText(qty)}`} style={[styles.stepper, compact && styles.stepperCompact, wide && styles.wide]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`One less ${label}`}
        onPress={() => onChange(Math.max(0, Math.ceil(qty) - 1))}
        hitSlop={6}
        style={styles.stepTouch}
      >
        <Icon name={qty <= 1 ? 'close' : 'minus'} size={20} color={colors.white} />
      </Pressable>
      <Text variant="button" color={colors.white} style={[styles.qty, wide && styles.qtyWide]} accessibilityLiveRegion="polite">
        {qtyText(qty)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`One more ${label}`}
        onPress={() => onChange(Math.floor(qty) + 1)}
        hitSlop={6}
        style={styles.stepTouch}
      >
        <Icon name="plus" size={20} color={colors.white} />
      </Pressable>
    </View>
  );
}

export const defaultUnit = (units: Unit[] | undefined, fallback: string) =>
  units?.find((u) => u.default) ?? units?.[0] ?? { uom: fallback, factor: 1, rate: null, default: true };

/** The Add / stepper on an item row, in the item's default unit, while an order is being taken. */
export function RowCartControl({ row }: { row: ItemRow }) {
  const customer = useActiveCustomer();
  const cart = useCart(customer?.id);
  if (!customer) return null;
  const unit = defaultUnit(row.units, row.uom);
  const qty = qtyInCart(cart.data, row.item_code, unit.uom);
  return (
    <Stepper
      compact
      qty={qty}
      label={`${row.item_name}, ${unit.uom}`}
      onChange={(next) =>
        changeLine(
          customer.id,
          { item_code: row.item_code, uom: unit.uom, qty: next },
          { item_name: row.item_name, image: row.image, unitPrice: unit.rate, stock_uom: row.uom, factor: unit.factor },
        )
      }
    />
  );
}

/** Main button to the cart for bottom bars, while an order is being taken. */
export function CartButton() {
  const customer = useActiveCustomer();
  const cart = useCart(customer?.id);
  if (!customer) return null;
  const count = cart.data?.count ?? 0;
  return (
    <Button
      icon="cart"
      label={count ? `Cart · ${formatMoney(cart.data?.totals.amount ?? 0)}` : 'Cart'}
      onPress={() => router.push({ pathname: '/cart', params: { customer: customer.id } })}
    />
  );
}

/** "Order for Sai Durga · 3 items · 12,400" above the bottom menu, with the way to the cart. */
export function CartBar() {
  const customer = useActiveCustomer();
  const cart = useCart(customer?.id);
  const saving = useCartSaving();
  if (!customer) return null;
  const count = cart.data?.count ?? 0;
  return (
    <View style={styles.barWrap}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Stop taking the order for ${customer.name}. The cart is kept.`}
          onPress={() => setActiveCustomer(null)}
          hitSlop={8}
          style={styles.barClose}
        >
          <Icon name="close" size={18} color={colors.white} />
        </Pressable>
        <View style={styles.barText}>
          <Text variant="label" color={colors.paleBlue} numberOfLines={1}>
            Order for {customer.name}
          </Text>
          <Text variant="control" color={colors.white} numberOfLines={1}>
            {count ? `${plural(count, 'item')} · ${formatMoney(cart.data?.totals.amount ?? 0)}` : 'Add items'}
            {saving ? ' · saving' : ''}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/cart', params: { customer: customer.id } })}
          style={({ pressed }) => [styles.barButton, pressed && styles.pressed]}
        >
          <Icon name="cart" size={20} color={colors.blue} />
          <Text variant="control" color={colors.blue}>
            Cart
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: size.touch,
    paddingHorizontal: space.md,
    borderRadius: radius.round,
    backgroundColor: colors.lightBlue,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  addCompact: { height: 36 },
  wide: { alignSelf: 'stretch', flex: 1, height: 52, borderRadius: 26 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: size.touch,
    borderRadius: radius.round,
    backgroundColor: colors.blue,
    alignSelf: 'flex-start',
    justifyContent: 'space-between',
  },
  stepperCompact: { height: 36 },
  stepTouch: { width: 44, height: '100%', alignItems: 'center', justifyContent: 'center' },
  qty: { minWidth: 28, textAlign: 'center' },
  qtyWide: { flex: 1 },
  barWrap: { width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.xl, paddingTop: space.sm },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: colors.blue,
    paddingLeft: space.sm,
    paddingRight: 6,
  },
  barClose: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  barText: { flex: 1, minWidth: 0 },
  barButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: size.touch,
    paddingHorizontal: space.lg,
    borderRadius: radius.round,
    backgroundColor: colors.white,
  },
});
