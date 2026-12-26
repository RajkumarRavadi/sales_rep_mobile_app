import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Text } from '@/components/Text';
import { RowCartControl } from '@/features/cart/CartControls';
import { fileSource } from '@/lib/api';
import { formatCount, formatDay, formatMoney } from '@/lib/format';
import { colors, radius, space } from '@/theme';

import type { ItemRow, ListKind } from './useItems';

const LOW_LEVEL = 20;

const qty = (n: number) => formatCount(Math.round(n));

/** The tag on a row, as in the design: what matters most for this list. */
export function itemTag(row: ItemRow, kind: ListKind): { text: string; ink: string; fill: string } {
  if (row.arriving_on) {
    return { text: `${row.late ? 'Due' : 'Arrives'} ${formatDay(row.arriving_on)}`, ink: colors.blue, fill: colors.lightBlue };
  }
  if (row.out_of_stock || row.stock <= 0) return { text: 'Out of stock', ink: colors.orange, fill: colors.lightOrange };
  if (kind === 'low' || row.stock < LOW_LEVEL) {
    return { text: `Only ${qty(row.stock)} left`, ink: colors.orange, fill: colors.lightOrange };
  }
  if (kind === 'top' && row.sold_qty != null) return { text: `${qty(row.sold_qty)} sold`, ink: colors.black, fill: colors.mist };
  if (row.offer) return { text: row.offer.label, ink: colors.green, fill: colors.lightGreen };
  return { text: `${qty(row.stock)} in stock`, ink: colors.black, fill: colors.mist };
}

export function packText(row: Pick<ItemRow, 'pack' | 'uom'>) {
  return row.pack ? `${row.pack.uom} of ${row.pack.factor}` : row.uom;
}

type Props = { row: ItemRow; kind: ListKind; first: boolean; last: boolean };

export const ItemRowView = memo(function ItemRowView({ row, kind, first, last }: Props) {
  const tag = itemTag(row, kind);
  const level = row.arriving_on ? 0 : Math.max(Math.min(row.stock / 540, 1), row.stock > 0 ? 0.06 : 0);
  const low = row.stock < LOW_LEVEL;
  const spoken = [
    row.item_name,
    row.price != null ? `${formatMoney(row.offer_price ?? row.price)} per ${row.price_uom}` : 'no price',
    tag.text,
  ].join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={() => router.push({ pathname: '/item/[code]', params: { code: row.item_code, name: row.item_name } })}
      style={({ pressed }) => [styles.card, first && styles.first, last && styles.last, pressed && styles.pressed]}
    >
      <View style={[styles.row, !first && styles.line]}>
        <Avatar name={row.item_name} source={fileSource(row.image)} size={48} />
        <View style={styles.text}>
          <View style={[styles.tag, { backgroundColor: tag.fill }]}>
            <Text variant="label" color={tag.ink} maxFontSizeMultiplier={1.2}>
              {tag.text}
            </Text>
          </View>
          <Text variant="row" numberOfLines={2}>
            {row.item_name}
          </Text>
          <View style={styles.priceLine}>
            {row.price != null ? (
              <>
                <Text variant="detailStrong">{formatMoney(row.offer_price ?? row.price)}</Text>
                {row.offer_price != null ? (
                  <Text variant="detail" color={colors.grey} style={styles.struck}>
                    {formatMoney(row.price)}
                  </Text>
                ) : null}
                <Text variant="detail" color={colors.grey}>
                  {row.price_uom ? `/ ${row.price_uom}` : ''} · {packText(row)}
                </Text>
              </>
            ) : (
              <Text variant="detail" color={colors.grey}>
                No price · {packText(row)}
              </Text>
            )}
          </View>
          <View style={styles.meterLine}>
            <View style={styles.meter}>
              <View
                style={[styles.meterFill, { width: `${level * 100}%`, backgroundColor: low ? colors.overdueBar : colors.blue }]}
              />
            </View>
            <Text variant="label" color={low ? colors.orange : colors.grey}>
              {row.arriving_on ? `${qty(row.incoming_qty ?? 0)} coming` : `${qty(row.stock)} ${row.uom}`}
            </Text>
          </View>
          <RowCartControl row={row} />
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, paddingHorizontal: space.xl },
  first: { paddingTop: 2, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  last: { paddingBottom: 2, borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  pressed: { opacity: 0.7 },
  row: { flexDirection: 'row', gap: space.md, paddingVertical: space.lg, borderTopWidth: 1, borderTopColor: 'transparent' },
  line: { borderTopColor: colors.rowLine },
  text: { flex: 1, minWidth: 0, gap: 4 },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.round },
  priceLine: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' },
  struck: { textDecorationLine: 'line-through' },
  meterLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 2 },
  meter: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.menuLine, overflow: 'hidden' },
  meterFill: { height: 6, borderRadius: 3 },
});
