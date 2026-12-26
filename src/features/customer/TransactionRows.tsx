import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { formatDay, formatMoney, formatShortMoney, formatMonth, plural } from '@/lib/format';
import { colors, radius, space } from '@/theme';

import { StatTile, TileGrid } from '@/components/Blocks';
import { openTransaction } from '@/features/transactions/TransactionRowView';
import type { InvoiceRow, InvoicesSummary, OrderRow, OrdersSummary } from './useCustomerDetail';

export function OrdersSummaryTiles({ summary }: { summary: OrdersSummary }) {
  return (
    <TileGrid>
      <StatTile
        icon="trend"
        value={formatShortMoney(summary.amount_since)}
        label={`since ${formatMonth(summary.since.slice(0, 7))}`}
      />
      <StatTile icon="truck" value={String(summary.to_deliver)} label="to deliver" />
    </TileGrid>
  );
}

export function InvoicesSummaryTiles({ summary }: { summary: InvoicesSummary }) {
  const { overdue, next_due: next } = summary;
  return (
    <TileGrid>
      <StatTile
        icon="warning"
        tone={overdue.amount > 0 ? 'orange' : 'green'}
        value={overdue.amount > 0 ? formatShortMoney(overdue.amount) : 'None'}
        label="overdue"
      />
      {next ? (
        <StatTile icon="clock" value={formatShortMoney(next.amount)} label={`due ${formatDay(next.due_date)}`} />
      ) : (
        <StatTile icon="coins" value={formatShortMoney(summary.outstanding_total)} label="outstanding" />
      )}
    </TileGrid>
  );
}

const orderStatus: Record<OrderRow['app_status'], { label: string; color: string }> = {
  placed: { label: 'Placed', color: colors.blue },
  partly_delivered: { label: 'Partly delivered', color: colors.blue },
  delivered: { label: 'Delivered', color: colors.green },
  on_hold: { label: 'On hold', color: colors.orange },
  closed: { label: 'Closed', color: colors.grey },
};

type Edge = { first: boolean; last: boolean };

export const OrderLine = memo(function OrderLine({ row, first, last }: { row: OrderRow } & Edge) {
  const status = orderStatus[row.app_status];
  const label =
    row.app_status === 'partly_delivered' ? `${status.label} ${Math.round(row.per_delivered)}%` : status.label;
  return (
    <Line
      first={first}
      last={last}
      onPress={() => openTransaction('Sales Order', row.name)}
      title={row.name}
      detail={[formatDay(row.transaction_date), plural(row.items_count, 'item')].filter(Boolean).join(', ')}
      amount={formatMoney(row.grand_total)}
      status={label}
      statusColor={status.color}
    />
  );
});

export const InvoiceLine = memo(function InvoiceLine({ row, first, last }: { row: InvoiceRow } & Edge) {
  const partlyPaid = row.outstanding_amount > 0 && row.outstanding_amount < row.grand_total;
  let status: { label: string; color: string };
  switch (row.app_status) {
    case 'overdue':
      status = { label: `${plural(row.days_late ?? 0, 'day')} late`, color: colors.orange };
      break;
    case 'due':
      status = { label: row.due_date ? `Due ${formatDay(row.due_date)}` : 'Due', color: colors.grey };
      break;
    case 'paid':
      status = { label: 'Paid', color: colors.green };
      break;
    default:
      status = { label: 'Return', color: colors.grey };
  }
  const detail = [formatDay(row.posting_date), partlyPaid && `${formatMoney(row.outstanding_amount)} left`]
    .filter(Boolean)
    .join(', ');
  return (
    <Line
      first={first}
      last={last}
      onPress={() => openTransaction('Sales Invoice', row.name)}
      title={row.name}
      detail={detail}
      amount={formatMoney(row.grand_total)}
      status={status.label}
      statusColor={status.color}
    />
  );
});

type LineProps = Edge & {
  onPress: () => void;
  title: string;
  detail: string;
  amount: string;
  status: string;
  statusColor: string;
};

/** Rows are drawn one by one while scrolling, so together they make up one card. */
function Line({ first, last, onPress, title, detail, amount, status, statusColor }: LineProps) {
  return (
    <View style={[styles.card, first && styles.firstCard, last && styles.lastCard]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.row, !first && styles.line, pressed && styles.pressed]}
      >
        <View style={styles.left}>
          <Text variant="row" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="detail" color={colors.grey} style={styles.detail}>
            {detail}
          </Text>
        </View>
        <View style={styles.right}>
          <Text variant="row">{amount}</Text>
          <Text variant="detailStrong" color={statusColor} style={styles.detail}>
            {status}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, paddingHorizontal: space.xl },
  firstCard: { paddingTop: 2, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  lastCard: { paddingBottom: 2, borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: 'transparent',
  },
  line: { borderTopColor: colors.rowLine },
  left: { flex: 1, minWidth: 0 },
  right: { alignItems: 'flex-end' },
  detail: { marginTop: 3 },
  pressed: { opacity: 0.6 },
});
