import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { ApiError, apiPost } from '@/lib/api';
import { formatMonth, formatShortMoney, plural } from '@/lib/format';
import { colors, space } from '@/theme';

import { ResultLayout } from './ResultLayout';
import { type Report, type ReportKind, useReport } from './useResults';

const TABS: { id: ReportKind; label: string }[] = [
  { id: 'month', label: 'By month' },
  { id: 'customer', label: 'By customer' },
  { id: 'item_group', label: 'By item' },
];

const BAR_HEIGHT = 120;

export function ReportsScreen() {
  const [by, setBy] = useState<ReportKind>('month');
  const query = useReport(by);
  const send = useMutation({
    mutationFn: () => apiPost<{ sent_to: string[] }>('sales_rep.api.results.reports.send_report', { by }),
    onSuccess: ({ sent_to }) => Alert.alert('Report sent', `Emailed to ${sent_to.join(', ')}.`),
    onError: (error) =>
      Alert.alert('Could not send', error instanceof ApiError && error.serverMessage ? error.serverMessage : 'Try again later.'),
  });

  return (
    <ResultLayout
      title="Reports"
      subtitle="Your own sales"
      query={query}
      actions={
        <Button
          kind="main"
          icon="document"
          label={send.isPending ? 'Sending…' : send.isSuccess ? 'Sent' : 'Send report'}
          onPress={() => send.mutate()}
          disabled={send.isPending || !query.data}
        />
      }
    >
      {(data) => (
        <>
          <UnderlineTabs
            tabs={TABS}
            value={by}
            onChange={(next) => {
              setBy(next);
              send.reset();
            }}
          />
          {data.by !== by ? null : by === 'month' ? (
            <ByMonth data={data} />
          ) : by === 'customer' ? (
            <ByCustomer data={data} />
          ) : (
            <ByItem data={data} />
          )}
        </>
      )}
    </ResultLayout>
  );
}

function ByMonth({ data }: { data: Report }) {
  const rows = data.rows as { month: string; amount: number }[];
  const top = Math.max(...rows.map((r) => r.amount), 1);
  return (
    <>
      <Card style={styles.card}>
        <Text variant="detail" color={colors.grey}>
          Last {plural(data.period?.months ?? rows.length, 'month')}
        </Text>
        <Text variant="title">{formatShortMoney(data.total)}</Text>
        <View style={styles.bars}>
          {rows.map((row) => (
            <View
              key={row.month}
              accessible
              accessibilityLabel={`${formatMonth(row.month, true)}, ${formatShortMoney(row.amount)}`}
              style={styles.barColumn}
            >
              <Text variant="label" color={colors.grey}>
                {(row.amount / 100000).toFixed(1)}
              </Text>
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.max((row.amount / top) * BAR_HEIGHT, 4),
                    backgroundColor: data.best?.month === row.month ? colors.blue : colors.barLight,
                  },
                ]}
              />
              <Text variant="label" color={colors.grey}>
                {formatMonth(row.month)}
              </Text>
            </View>
          ))}
        </View>
        <Text variant="detail" color={colors.grey}>
          Numbers in lakhs
        </Text>
      </Card>
      <View style={styles.tiles}>
        <Card style={styles.tile}>
          <Text variant="heading">{data.best ? formatMonth(data.best.month) : '—'}</Text>
          <Text variant="detail" color={colors.grey}>
            best month
          </Text>
        </Card>
        <Card style={styles.tile}>
          <Text variant="heading">{formatShortMoney(data.average ?? 0)}</Text>
          <Text variant="detail" color={colors.grey}>
            average month
          </Text>
        </Card>
      </View>
    </>
  );
}

function ByCustomer({ data }: { data: Report }) {
  const rows = data.rows as { customer: string; customer_name: string; amount: number; orders: number }[];
  if (!rows.length) return <Empty text="No orders yet this month." />;
  const top = Math.max(...rows.map((r) => r.amount), 1);
  return (
    <Card style={styles.card}>
      {rows.map((row) => (
        <View key={row.customer} accessible style={styles.line}>
          <View style={styles.lineTop}>
            <Text variant="row" numberOfLines={1} style={styles.flex}>
              {row.customer_name}
            </Text>
            <Text variant="row">{formatShortMoney(row.amount)}</Text>
          </View>
          <ProgressBar value={row.amount / top} height={8} label={`${row.customer_name}, ${plural(row.orders, 'order')}`} />
        </View>
      ))}
    </Card>
  );
}

function ByItem({ data }: { data: Report }) {
  const rows = data.rows as { item_group: string; amount: number; share: number }[];
  if (!rows.length) return <Empty text="No orders yet this month." />;
  return (
    <Card style={styles.card}>
      {rows.map((row) => (
        <View key={row.item_group} accessible style={styles.line}>
          <View style={styles.lineTop}>
            <Text variant="row" numberOfLines={1} style={styles.flex}>
              {row.item_group}
            </Text>
            <Text variant="row">{formatShortMoney(row.amount)}</Text>
          </View>
          <ProgressBar value={row.share / 100} height={8} label={`${row.item_group}, ${row.share} percent of sales`} />
          <Text variant="detail" color={colors.grey}>
            {row.share}% of sales
          </Text>
        </View>
      ))}
    </Card>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <Card style={styles.card}>
      <Text variant="detail" color={colors.grey}>
        {text}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.xl, gap: space.md },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  barColumn: { flex: 1, alignItems: 'center', gap: 6 },
  bar: { width: '100%', maxWidth: 40, borderRadius: 8 },
  tiles: { flexDirection: 'row', gap: space.sm },
  tile: { flex: 1, padding: space.lg, gap: 2 },
  line: { gap: 6 },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1, minWidth: 0 },
});
