import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { formatMonth, formatShortMoney, plural } from '@/lib/format';
import { colors, space } from '@/theme';

import { ResultLayout } from './ResultLayout';
import { useTargetHistory } from './useResults';

export function TargetHistoryScreen() {
  const query = useTargetHistory();
  return (
    <ResultLayout title="Past targets" subtitle="Last 6 months" query={query}>
      {(data) => {
        const top = Math.max(...data.months.map((m) => Math.max(m.sold, m.target ?? 0)), 1);
        return (
          <>
            {data.finished_with_target ? (
              <Card style={styles.summary}>
                <Text variant="heading">
                  {data.finished_on_target} of {data.finished_with_target}
                </Text>
                <Text variant="detail" color={colors.grey}>
                  finished months on target
                </Text>
              </Card>
            ) : null}
            <Card style={styles.list}>
              {data.months.map((month) => {
                const missed = month.on_target === false;
                const color = missed ? colors.overdueBar : month.current ? colors.blue : colors.green;
                return (
                  <View key={month.month} accessible style={styles.row}>
                    <View style={styles.rowTop}>
                      <Text variant="row">{formatMonth(month.month)}</Text>
                      <Text variant="detailStrong" color={missed ? colors.orange : colors.grey}>
                        {formatShortMoney(month.sold)}
                        {month.target != null ? ` of ${formatShortMoney(month.target)}` : ' (no target)'}
                      </Text>
                    </View>
                    <ProgressBar
                      value={month.sold / top}
                      marker={month.target != null ? month.target / top : null}
                      color={color}
                      height={8}
                      label={`${formatMonth(month.month, true)}: ${formatShortMoney(month.sold)} sold`}
                    />
                  </View>
                );
              })}
            </Card>
            <Text variant="detail" color={colors.grey} style={styles.note}>
              Orange months ended below target. The black line is the target. This month has{' '}
              {plural(data.days_left, 'day')} left.
            </Text>
          </>
        );
      }}
    </ResultLayout>
  );
}

const styles = StyleSheet.create({
  summary: { padding: space.xl, gap: 2 },
  list: { padding: space.xl, gap: space.xl },
  row: { gap: space.sm },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  note: { paddingHorizontal: space.xs },
});
