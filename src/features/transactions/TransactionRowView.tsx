import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { formatDay, formatMoney, plural } from '@/lib/format';
import { colors, radius, space } from '@/theme';

import { type Kind, nounOf, type Tone, type TransactionRow } from './useTransactions';

/** Ink and fill for the API's tones. */
export const toneColors: Record<Tone, { ink: string; fill: string }> = {
  blue: { ink: colors.blue, fill: colors.lightBlue },
  orange: { ink: colors.orange, fill: colors.lightOrange },
  green: { ink: colors.green, fill: colors.lightGreen },
  grey: { ink: colors.grey, fill: colors.mist },
  red: { ink: colors.orange, fill: colors.lightOrange },
};

const kindIcon: Record<Kind, IconName> = {
  orders: 'cart',
  quotes: 'document',
  invoices: 'document',
  deliveries: 'truck',
  payments: 'received',
  returns: 'undo',
};

/** The tile shows a tick when the transaction is done and a warning when it needs attention. */
export function rowIcon(kind: Kind, tone: Tone): IconName {
  if (tone === 'green' && kind !== 'payments') return 'check';
  if (tone === 'orange' || tone === 'red') return 'warning';
  return kindIcon[kind];
}

export const openTransaction = (doctype: string, name: string) =>
  router.push({ pathname: '/transaction/[doctype]/[name]', params: { doctype, name } });

/** "Order SAL-ORD-2026-00012, today" and the tab's own detail. */
function subLine(kind: Kind, row: TransactionRow) {
  const day = row.date ? formatDay(row.date) : '';
  const when = /^(Today|Yesterday|Tomorrow)$/.test(day) ? day.toLowerCase() : day;
  return `${nounOf(kind)} ${row.name}${when ? `, ${when}` : ''}`;
}

/** The status under the amount: "Due 28 Dec", "12,400 left", "Ends 31 Dec", or the API's label. */
function stateText(kind: Kind, row: TransactionRow) {
  if (row.workflow_state) return row.workflow_state;
  if (kind === 'invoices') {
    if (row.app_status === 'part_paid' && row.outstanding) return `${formatMoney(row.outstanding, row.currency)} left`;
    if (row.app_status === 'due' && row.due_date) return `Due ${formatDay(row.due_date)}`;
  }
  if (kind === 'quotes' && row.app_status === 'open' && row.valid_till) return `Ends ${formatDay(row.valid_till)}`;
  if (kind === 'orders' && row.app_status === 'partly_delivered' && row.per_delivered)
    return `${row.label} ${Math.round(row.per_delivered)}%`;
  return row.label;
}

function valueText(kind: Kind, row: TransactionRow) {
  if (kind === 'deliveries' && row.total_qty) return plural(Math.round(row.total_qty), 'unit');
  return formatMoney(row.amount, row.currency);
}

type Props = { kind: Kind; row: TransactionRow };

/** A white rounded row from the Transactions design: tile, customer and number, amount and status. */
export const TransactionRowView = memo(function TransactionRowView({ kind, row }: Props) {
  const tone = toneColors[row.tone];
  const sub = subLine(kind, row);
  const state = stateText(kind, row);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${row.customer_name ?? ''}, ${sub}, ${valueText(kind, row)}, ${state}`}
      onPress={() => openTransaction(row.doctype, row.name)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.tile, { backgroundColor: tone.fill }]}>
        <Icon name={rowIcon(kind, row.tone)} color={tone.ink} />
      </View>
      <View style={styles.text}>
        <Text variant="row" numberOfLines={1}>
          {row.customer_name || row.customer || '—'}
        </Text>
        <Text variant="detail" color={colors.grey} numberOfLines={1} style={styles.sub}>
          {sub}
        </Text>
      </View>
      <View style={styles.right}>
        <Text variant="button">{valueText(kind, row)}</Text>
        <Text variant="detailStrong" color={tone.ink} numberOfLines={1}>
          {state}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  pressed: { opacity: 0.7 },
  tile: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  sub: { marginTop: 2 },
  right: { alignItems: 'flex-end', maxWidth: '45%' },
});
