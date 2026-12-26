import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { fileSource } from '@/lib/api';
import { daysFromToday, formatDay, formatMoney, formatMonth, plural } from '@/lib/format';
import { colors, space } from '@/theme';

import { Avatar } from '@/components/Avatar';
import { InfoRow, Section, StatTile, Switch, TileGrid } from '@/components/Blocks';
import type { Overview } from './useCustomerDetail';

type Insights = Overview['insights'];

const BAR_HEIGHT = 112;

export function InsightsTab({ insights }: { insights: Insights }) {
  const [range, setRange] = useState<'5' | '10'>('5');
  const months = insights.monthly_sales.slice(-Number(range));
  const [picked, setPicked] = useState<string>();
  const selected = months.find((m) => m.month === picked) ?? months[months.length - 1];
  const total = months.reduce((sum, m) => sum + m.amount, 0);
  const top = Math.max(...months.map((m) => m.amount), 1);
  const topItem = Math.max(...insights.top_items.map((i) => i.amount), 1);

  return (
    <View style={styles.tab}>
      <Card style={styles.chart}>
        <View style={styles.chartTop}>
          <View accessible>
            <Text variant="title">{formatMoney(Math.round(selected?.amount ?? 0))}</Text>
            <Text variant="detail" color={colors.grey}>
              {selected ? `${formatMonth(selected.month, true)}${selected.partial ? ' so far' : ''}` : ''}
            </Text>
          </View>
          <View accessible style={styles.chartTotal}>
            <Text variant="row">{formatMoney(Math.round(total))}</Text>
            <Text variant="detail" color={colors.grey}>
              in {range} months
            </Text>
          </View>
        </View>
        <View style={styles.bars}>
          {months.map((m) => {
            const on = m.month === selected?.month;
            const height = Math.max(Math.round((Math.max(m.amount, 0) / top) * BAR_HEIGHT), 4);
            return (
              <Pressable
                key={m.month}
                accessibilityRole="button"
                accessibilityLabel={`${formatMonth(m.month, true)}, ${formatMoney(Math.round(m.amount))}`}
                accessibilityState={{ selected: on }}
                onPress={() => setPicked(m.month)}
                style={styles.barTouch}
              >
                <View style={[styles.bar, { height, backgroundColor: on ? colors.blue : colors.barLight }]} />
                <Text variant="label" color={on ? colors.black : colors.grey} maxFontSizeMultiplier={1.2}>
                  {formatMonth(m.month)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Switch
          label="Months shown"
          value={range}
          onChange={(value) => {
            setRange(value);
            setPicked(undefined);
          }}
          options={[
            { id: '5', label: '5 months' },
            { id: '10', label: '10 months' },
          ]}
        />
      </Card>

      <TileGrid>
        <StatTile
          icon="clock"
          value={insights.order_gap_days != null ? plural(insights.order_gap_days, 'day') : 'Not yet'}
          label={insights.order_gap_days != null ? 'order gap' : 'enough orders'}
        />
        <StatTile icon="calendar" value={nextOrderText(insights.next_order_expected)} label="next order" />
        <StatTile
          icon="cart"
          value={insights.average_order_value != null ? formatMoney(Math.round(insights.average_order_value)) : '—'}
          label="average order"
        />
        {insights.average_days_late != null ? (
          insights.average_days_late > 0 ? (
            <StatTile icon="warning" tone="orange" value={plural(insights.average_days_late, 'day')} label="usually late" />
          ) : (
            <StatTile icon="coins" tone="green" value="On time" label="usually pays" />
          )
        ) : (
          <StatTile icon="coins" value="—" label="payment habit" />
        )}
      </TileGrid>

      {insights.top_items.length > 0 ? (
        <Section title="Buys most">
          {insights.top_items.map((item) => (
            <View key={item.item_code} style={styles.itemRow}>
              <Avatar name={item.item_name} source={fileSource(item.image)} size={48} />
              <View accessible style={styles.itemText}>
                <View style={styles.itemTop}>
                  <Text variant="row" numberOfLines={1} style={styles.itemName}>
                    {item.item_name}
                  </Text>
                  <Text variant="row">{formatMoney(Math.round(item.amount))}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.max((item.amount / topItem) * 100, 2)}%` }]} />
                </View>
              </View>
            </View>
          ))}
        </Section>
      ) : null}

      {insights.suggestions.length > 0 ? (
        <Section title="Try to sell">
          {insights.suggestions.map((item) => (
            <InfoRow
              key={item.item_code}
              lead={<Avatar name={item.item_name} source={fileSource(item.image)} size={48} />}
              title={item.item_name}
              detail={
                item.reason === 'stopped'
                  ? `Stopped in ${item.last_bought ? formatMonth(item.last_bought.slice(0, 7), true) : 'a while'}`
                  : 'Similar customers buy it'
              }
              detailColor={item.reason === 'stopped' ? colors.orange : colors.grey}
            />
          ))}
        </Section>
      ) : null}
    </View>
  );
}

function nextOrderText(iso: string | null) {
  if (!iso) return '—';
  return daysFromToday(iso) < 0 ? `Due ${formatDay(iso)}` : formatDay(iso);
}

const styles = StyleSheet.create({
  tab: { gap: space.md },
  chart: { padding: space.xl, gap: space.xl },
  chartTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: space.md },
  chartTotal: { alignItems: 'flex-end' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: BAR_HEIGHT + 32 },
  barTouch: { flex: 1, minWidth: 0, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: space.sm },
  bar: { width: '100%', maxWidth: 44, borderRadius: 9 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  itemText: { flex: 1, minWidth: 0 },
  itemTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: 7 },
  itemName: { flex: 1, minWidth: 0 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.menuLine },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.blue },
});
