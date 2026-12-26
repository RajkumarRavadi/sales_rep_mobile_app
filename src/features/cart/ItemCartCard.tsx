import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import type { ItemDetail } from '@/features/items/useItems';
import { formatMoney } from '@/lib/format';
import { colors, radius, size, space } from '@/theme';

import { defaultUnit, qtyText, Stepper } from './CartControls';
import { changeLine, qtyInCart, useActiveCustomer } from './cartState';
import { useCart } from './useCart';

/** On the item page while taking an order: pick a unit (with its price for this customer), set the quantity. */
export function ItemCartCard({ data }: { data: ItemDetail }) {
  const customer = useActiveCustomer();
  const cart = useCart(customer?.id);
  const units = data.units?.length ? data.units : [defaultUnit(undefined, data.item.stock_uom)];
  const [uom, setUom] = useState(defaultUnit(units, data.item.stock_uom).uom);
  if (!customer) return null;

  const unit = units.find((u) => u.uom === uom) ?? units[0];
  const qty = qtyInCart(cart.data, data.item.item_code, unit.uom);
  const elsewhere = (cart.data?.lines ?? []).filter((l) => !l.is_free_item && l.item_code === data.item.item_code && l.uom !== unit.uom);
  const line = cart.data?.lines.find((l) => !l.is_free_item && l.item_code === data.item.item_code && l.uom === unit.uom);
  const set = (next: number) =>
    changeLine(
      customer.id,
      { item_code: data.item.item_code, uom: unit.uom, qty: next },
      { item_name: data.item.item_name, image: data.item.image, unitPrice: unit.rate, stock_uom: data.item.stock_uom, factor: unit.factor },
    );

  return (
    <Card style={styles.card}>
      <Text variant="row" accessibilityRole="header">
        Add for {customer.name}
      </Text>
      {units.length > 1 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Unit" style={styles.units}>
          {units.map((u) => {
            const on = u.uom === unit.uom;
            return (
              <Pressable
                key={u.uom}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => setUom(u.uom)}
                style={[styles.unit, on && styles.unitOn]}
              >
                <Text variant="control" color={on ? colors.white : colors.black}>
                  {u.uom}
                  {u.factor !== 1 ? ` of ${qtyText(u.factor)}` : ''}
                </Text>
                <Text variant="label" color={on ? colors.paleBlue : colors.grey}>
                  {u.rate != null ? formatMoney(u.rate) : 'No price'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <View style={styles.row}>
        <View style={styles.price}>
          <Text variant="heading">{formatMoney(line?.rate ?? unit.rate ?? 0)}</Text>
          <Text variant="detail" color={colors.grey}>
            per {unit.uom}
            {line && line.rate !== line.price_list_rate && line.price_list_rate
              ? ` · list ${formatMoney(line.price_list_rate)}`
              : ''}
            {line?.offer ? ` · ${line.offer}` : ''}
          </Text>
        </View>
        <Stepper qty={qty} onChange={set} label={`${data.item.item_name}, ${unit.uom}`} />
      </View>
      {line ? (
        <Text variant="detailStrong">
          In the cart: {qtyText(line.qty)} {line.uom} = {formatMoney(line.amount)}
        </Text>
      ) : null}
      {elsewhere.map((l) => (
        <Text key={l.line} variant="detail" color={colors.grey}>
          Also {qtyText(l.qty)} {l.uom} in the cart
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.xl, gap: space.md },
  units: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  unit: {
    minHeight: size.touch,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.field,
    backgroundColor: colors.mist,
    justifyContent: 'center',
  },
  unitOn: { backgroundColor: colors.blue },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  price: { flex: 1, minWidth: 0 },
});
