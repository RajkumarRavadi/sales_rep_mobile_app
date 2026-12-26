import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Section } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { Bone } from '@/components/Loading';
import { Text } from '@/components/Text';
import { fileSource } from '@/lib/api';
import { formatShortMoney } from '@/lib/format';
import { colors, radius, space } from '@/theme';

import { TabLoading } from './OverviewTab';
import type { Selling } from './useHome';

function Trend({ change }: { change: number | null }) {
  if (change == null) {
    return (
      <Text variant="detailStrong" color={colors.grey}>
        New
      </Text>
    );
  }
  return (
    <Text variant="detailStrong" color={change < 0 ? colors.orange : colors.green}>
      {change > 0 ? '+' : change < 0 ? '−' : ''}
      {Math.abs(change)}%
    </Text>
  );
}

type Props = { data?: Selling; group?: string; onGroup: (name: string) => void; loadingList: boolean };

export function SellingTab({ data, group, onGroup, loadingList }: Props) {
  if (!data) return <TabLoading />;
  if (data.warning) return null;
  const top = Math.max(...data.items.rows.map((row) => row.amount), 1);

  return (
    <View style={styles.tab}>
      {data.groups.length > 0 ? (
        <View style={styles.groups}>
          {data.groups.map((g) => {
            const on = g.item_group === group;
            return (
              <Pressable
                key={g.item_group}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${g.item_group}, ${g.change == null ? 'new' : `${g.change} percent`}`}
                onPress={() => onGroup(g.item_group)}
                style={[styles.groupCard, on && styles.groupOn]}
              >
                <Avatar name={g.item_group} source={fileSource(g.image)} />
                <Text variant="row" numberOfLines={1}>
                  {g.item_group}
                </Text>
                <Trend change={g.change} />
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Section title={group ?? 'Your top items'}>
        {group && data.items.total != null ? (
          <Text variant="heading">{formatShortMoney(data.items.total)}</Text>
        ) : null}
        {loadingList ? (
          [0, 1, 2].map((key) => <Bone key={key} width="100%" height={40} />)
        ) : data.items.rows.length === 0 ? (
          <Text variant="detail" color={colors.grey}>
            Nothing sold yet this month.
          </Text>
        ) : (
          data.items.rows.map((row) => (
            <View key={row.item_code} accessible style={styles.item}>
              <Avatar name={row.item_name} source={fileSource(row.image)} />
              <View style={styles.itemText}>
                <View style={styles.itemTop}>
                  <Text variant="row" numberOfLines={1} style={styles.flex}>
                    {row.item_name}
                  </Text>
                  <Text variant="row">{formatShortMoney(row.amount)}</Text>
                </View>
                <View style={styles.itemBottom}>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${Math.max((row.amount / top) * 100, 2)}%` }]} />
                  </View>
                  <Trend change={row.change} />
                </View>
              </View>
            </View>
          ))
        )}
      </Section>
      {data.groups.length === 0 && data.items.rows.length === 0 ? (
        <Card style={styles.none}>
          <Text variant="detail" color={colors.grey}>
            Orders you take this month will show here, compared with last month.
          </Text>
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { gap: space.md },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  groupCard: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 76,
    padding: space.md,
    gap: 6,
    alignItems: 'center',
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.white,
  },
  groupOn: { borderColor: colors.blue },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  itemText: { flex: 1, minWidth: 0, gap: 7 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  itemBottom: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1, minWidth: 0 },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.menuLine },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.blue },
  none: { padding: space.xl },
});
