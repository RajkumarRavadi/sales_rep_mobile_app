import { StyleSheet, View } from 'react-native';

import { StatTile, TileGrid } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { daysFromToday, formatMoney, formatShortMoney } from '@/lib/format';
import { colors, space } from '@/theme';

import { TabLoading } from './OverviewTab';
import type { MyWork } from './useHome';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BAR_HEIGHT = 96;

function dayLabel(iso: string) {
  if (daysFromToday(iso) === 0) return 'Today';
  const [year, month, day] = iso.split('-').map(Number);
  return WEEKDAYS[new Date(year, month - 1, day).getDay()];
}

export function WorkTab({ data }: { data?: MyWork }) {
  if (!data) return <TabLoading />;
  if (data.warning) return null;
  const most = Math.max(...data.visits_by_day.map((d) => d.visits), 1);
  const receivables = data.receivables;

  return (
    <View style={styles.tab}>
      <Card style={styles.card}>
        <Text variant="row" accessibilityRole="header">
          Visits each day
        </Text>
        <Text variant="detail" color={colors.grey}>
          Last 6 days
        </Text>
        <View style={styles.bars}>
          {data.visits_by_day.map((day) => {
            const today = daysFromToday(day.date) === 0;
            return (
              <View
                key={day.date}
                accessible
                accessibilityLabel={`${dayLabel(day.date)}, ${day.visits} visits`}
                style={styles.barColumn}
              >
                <Text variant="detailStrong">{day.visits}</Text>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max((day.visits / most) * BAR_HEIGHT, 4),
                      backgroundColor: today ? colors.blue : colors.barLight,
                    },
                  ]}
                />
                <Text variant="label" color={today ? colors.black : colors.grey}>
                  {dayLabel(day.date)}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <TileGrid>
        <StatTile
          icon="target"
          value={data.visit_conversion != null ? `${data.visit_conversion}%` : '—'}
          label="visits sold"
        />
        <StatTile
          icon="cart"
          value={data.average_order != null ? formatShortMoney(data.average_order) : '—'}
          label="average order"
        />
        <StatTile
          icon="customers"
          value={data.customers ? `${data.customers.visited} of ${data.customers.assigned}` : '—'}
          label="visited"
        />
        <StatTile icon="person" value={String(data.open_leads ?? 0)} label="open leads" />
      </TileGrid>

      {receivables ? (
        <Card style={styles.card}>
          <Text variant="detail" color={colors.grey}>
            Customers still have to pay
          </Text>
          <Text variant="title">{formatShortMoney(receivables.total)}</Text>
          {receivables.total > 0 ? (
            <View
              accessible
              accessibilityLabel={`${formatMoney(receivables.overdue)} overdue, ${formatMoney(receivables.not_due)} not yet due`}
              style={styles.split}
            >
              {receivables.overdue > 0 && <View style={[styles.splitPart, { flex: receivables.overdue, backgroundColor: colors.overdueBar }]} />}
              {receivables.not_due > 0 && <View style={[styles.splitPart, { flex: receivables.not_due, backgroundColor: colors.blue }]} />}
            </View>
          ) : null}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <Icon name="warning" size={16} color={colors.orange} />
              <Text variant="detailStrong" color={colors.orange}>
                Overdue {formatMoney(receivables.overdue)}
              </Text>
            </View>
            <Text variant="detailStrong" color={colors.grey}>
              Not yet due {formatMoney(receivables.not_due)}
            </Text>
          </View>
        </Card>
      ) : null}

      <TileGrid>
        <StatTile icon="calendar" value={String(data.days_worked ?? 0)} label="days worked" />
        <StatTile
          icon="clock"
          value={data.started_at ? data.started_at.slice(11, 16) : 'Not yet'}
          label="started today"
        />
      </TileGrid>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { gap: space.md },
  card: { padding: space.xl, gap: space.sm },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, marginTop: space.sm },
  barColumn: { flex: 1, alignItems: 'center', gap: 6 },
  bar: { width: '100%', maxWidth: 40, borderRadius: 8 },
  split: { flexDirection: 'row', gap: 2, height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.menuLine },
  splitPart: { height: 10 },
  legend: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
