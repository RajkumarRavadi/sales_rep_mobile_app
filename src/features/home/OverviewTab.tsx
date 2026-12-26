import { type Href, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconTile, InfoRow, Section, StatTile, TileGrid } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/Icon';
import { Bone } from '@/components/Loading';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { formatMonth, formatShortMoney, plural } from '@/lib/format';
import { colors, radius, size, space } from '@/theme';

import type { Overview } from './useHome';

export function OverviewTab({ data }: { data?: Overview }) {
  if (!data) return <TabLoading />;
  const { sold, counters, today, suggestions } = data;

  return (
    <View style={styles.tab}>
      {sold ? <SoldCard sold={sold} /> : null}

      {counters ? (
        <TileGrid>
          <StatTile icon="pin" value={String(counters.visits)} label="visits" />
          <StatTile icon="cart" value={String(counters.orders)} label="orders" />
          <StatTile icon="coins" value={formatShortMoney(counters.to_collect)} label="to collect" />
          <StatTile
            icon="addCustomer"
            value={
              counters.new_customer_target
                ? `${counters.new_customers} of ${counters.new_customer_target}`
                : String(counters.new_customers)
            }
            label="new customers"
          />
        </TileGrid>
      ) : null}

      <QuickActions />

      {today ? (
        <Card style={styles.next}>
          <IconTile icon="route" />
          <View style={styles.nextText}>
            {today.next_visit ? (
              <>
                <Text variant="row" numberOfLines={1}>
                  Next: {today.next_visit.customer_name}
                </Text>
                <Text variant="detail" color={colors.grey}>
                  {timeOf(today.next_visit.planned_at)}, {plural(today.visits_left_today, 'visit')} left today
                </Text>
              </>
            ) : (
              <>
                <Text variant="row">No more visits planned today</Text>
                <Text variant="detail" color={colors.grey}>
                  Plan visits from Route.
                </Text>
              </>
            )}
          </View>
        </Card>
      ) : null}

      {suggestions.length > 0 ? (
        <Section title="Worth doing today">
          {suggestions.map((s) =>
            s.kind === 'push_item_group' ? (
              <InfoRow
                key={`g-${s.item_group}`}
                lead={<IconTile icon="trend" tone="orange" />}
                title={`Push ${s.item_group}`}
                detail={`Down ${Math.abs(s.change)}% from ${formatMonth(s.compared_with, true)}`}
                detailColor={colors.orange}
              />
            ) : (
              <Pressable
                key={`c-${s.customer}`}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/customer/[id]', params: { id: s.customer, name: s.customer_name } })
                }
              >
                <InfoRow
                  lead={<IconTile icon="person" />}
                  title={`Visit ${s.customer_name}`}
                  detail={`No order for ${plural(s.days, 'day')}`}
                  actions={<Icon name="chevron" size={20} color={colors.grey} />}
                />
              </Pressable>
            ),
          )}
        </Section>
      ) : null}
    </View>
  );
}

function SoldCard({ sold }: { sold: NonNullable<Overview['sold']> }) {
  const hasTarget = sold.target != null && sold.target > 0;
  return (
    <Card style={styles.sold}>
      <Text variant="detail" color={colors.grey}>
        Sold this month
      </Text>
      <View style={styles.soldTop}>
        <Text variant="title">{formatShortMoney(sold.amount)}</Text>
        {hasTarget ? (
          <Text variant="detail" color={colors.grey}>
            of {formatShortMoney(sold.target ?? 0)} target
          </Text>
        ) : null}
      </View>
      {hasTarget ? (
        <>
          <ProgressBar
            value={sold.amount / (sold.target ?? 1)}
            marker={sold.plan_to_date != null ? sold.plan_to_date / (sold.target ?? 1) : null}
            label={`${sold.percent ?? 0} percent of the monthly target sold`}
          />
          <View style={[styles.chip, sold.status === 'ahead' ? styles.chipGood : styles.chipBad]}>
            <Text variant="detailStrong" color={sold.status === 'ahead' ? colors.green : colors.orange}>
              {sold.status === 'ahead' ? 'Ahead of plan' : 'Behind plan'}
            </Text>
          </View>
        </>
      ) : (
        <Text variant="detail" color={colors.grey}>
          No target set for this month. Ask your manager.
        </Text>
      )}
    </Card>
  );
}

const ACTIONS: { label: string; icon: IconName; href?: Href }[] = [
  { label: 'Orders', icon: 'cart' },
  { label: 'Tasks', icon: 'checklist' },
  { label: 'Offers', icon: 'tag' },
  { label: 'More', icon: 'grid', href: '/more' },
];

/** Orders, Tasks and Offers show but do nothing until their screens are built. */
function QuickActions() {
  return (
    <View style={styles.actions}>
      {ACTIONS.map(({ label, icon, href }) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ disabled: !href }}
          disabled={!href}
          onPress={() => href && router.push(href)}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <View style={styles.actionIcon}>
            <Icon name={icon} color={colors.blue} />
          </View>
          <Text variant="label" color={colors.black}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const timeOf = (dateTime: string) => dateTime.slice(11, 16);

export function TabLoading() {
  return (
    <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={styles.tab}>
      <Card style={styles.sold}>
        <Bone width={110} height={14} />
        <Bone width="50%" height={28} radius={10} />
        <Bone width="100%" height={10} />
      </Card>
      <TileGrid>
        {[0, 1, 2, 3].map((key) => (
          <Card key={key} style={styles.bone}>
            <Bone width={44} height={44} radius={16} />
            <View style={styles.boneText}>
              <Bone width="70%" height={18} />
              <Bone width="50%" height={12} />
            </View>
          </Card>
        ))}
      </TileGrid>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { gap: space.md },
  sold: { padding: space.xl, gap: space.md },
  soldTop: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' },
  chip: { alignSelf: 'flex-start', paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.round },
  chipGood: { backgroundColor: colors.lightGreen },
  chipBad: { backgroundColor: colors.lightOrange },
  next: { padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md },
  nextText: { flex: 1, minWidth: 0 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.xs },
  action: { flex: 1, alignItems: 'center', gap: 6, minHeight: size.touch },
  actionIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  pressed: { opacity: 0.6 },
  bone: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  boneText: { flex: 1, gap: 6 },
});
