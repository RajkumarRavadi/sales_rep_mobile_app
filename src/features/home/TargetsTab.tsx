import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Section, StatTile, TileGrid } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { TextButton } from '@/components/TextButton';
import { formatShortMoney } from '@/lib/format';
import { colors, space } from '@/theme';

import { TabLoading } from './OverviewTab';
import type { Targets } from './useHome';

const ofGoal = (done: number, goal: number | null) => (goal ? `${done} of ${goal}` : String(done));

export function TargetsTab({ data }: { data?: Targets }) {
  if (!data) return <TabLoading />;
  if (data.warning) return null;
  const target = data.target ?? null;
  const sold = data.sold ?? 0;

  return (
    <View style={styles.tab}>
      <Card style={styles.card}>
        {target ? (
          <>
            <Text variant="detail" color={colors.grey}>
              Still to sell
            </Text>
            <Text variant="title">{formatShortMoney(data.still_to_sell ?? 0)}</Text>
            <Text variant="detailStrong" color={data.still_to_sell ? colors.blue : colors.green}>
              {data.still_to_sell
                ? `${formatShortMoney(data.per_day_needed ?? 0)} a day will do it`
                : 'Target reached. Well done!'}
            </Text>
            <ProgressBar
              value={sold / target}
              marker={data.plan_to_date != null ? data.plan_to_date / target : null}
              label={`${Math.round((sold / target) * 100)} percent of the target sold`}
            />
            <View style={styles.row}>
              <Text variant="detail" color={colors.grey}>
                {formatShortMoney(sold)} of {formatShortMoney(target)}
              </Text>
              <Text variant="detail" color={colors.grey}>
                Black line: plan for today
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text variant="row">No target this month</Text>
            <Text variant="detail" color={colors.grey}>
              You have sold {formatShortMoney(sold)} so far. Your manager sets targets in ERPNext.
            </Text>
          </>
        )}
      </Card>

      {data.groups.length > 0 ? (
        <Section title="By item group">
          {data.groups.map((group) => (
            <View key={group.item_group} accessible style={styles.group}>
              <View style={styles.row}>
                <Text variant="row" numberOfLines={1} style={styles.flex}>
                  {group.item_group}
                </Text>
                <Text variant="detailStrong" color={group.to_go > 0 ? colors.grey : colors.green}>
                  {group.to_go > 0 ? `${formatShortMoney(group.to_go)} to go` : 'Done'}
                </Text>
              </View>
              <ProgressBar
                value={group.target ? group.sold / group.target : 0}
                height={8}
                color={group.to_go > 0 ? colors.blue : colors.green}
                label={`${group.item_group}, ${formatShortMoney(group.sold)} of ${formatShortMoney(group.target)}`}
              />
              <Text variant="detail" color={colors.grey}>
                {formatShortMoney(group.sold)} of {formatShortMoney(group.target)}
              </Text>
            </View>
          ))}
        </Section>
      ) : null}

      <TileGrid>
        <StatTile icon="pin" value={ofGoal(data.visits?.done ?? 0, data.visits?.target ?? null)} label="visits" />
        <StatTile
          icon="addCustomer"
          value={ofGoal(data.new_customers?.count ?? 0, data.new_customers?.target ?? null)}
          label="new customers"
        />
      </TileGrid>

      <View style={styles.link}>
        <TextButton label="See past targets" onPress={() => router.push('/results/targets')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { gap: space.md },
  card: { padding: space.xl, gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, flexWrap: 'wrap' },
  flex: { flex: 1, minWidth: 0 },
  group: { gap: 6 },
  link: { alignItems: 'center' },
});
