import { StyleSheet, View } from 'react-native';

import { IconTile, InfoRow, Section } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { formatDay, formatMoney, formatMonth, formatShortMoney, plural } from '@/lib/format';
import { colors, space } from '@/theme';

import { ResultLayout } from './ResultLayout';
import { type Incentives, useIncentives } from './useResults';

function partRow(part: Incentives['parts'][number]) {
  switch (part.kind) {
    case 'commission':
      return {
        title: `${part.rate}% of your sales`,
        detail: `${formatShortMoney(part.base)} sold`,
      };
    case 'target_bonus':
      return { title: 'Target bonus', detail: `At ${formatShortMoney(part.at)}` };
    default:
      return {
        title: 'New customer bonus',
        detail: `${plural(part.goal, 'customer')}, you have ${part.have}`,
      };
  }
}

export function IncentivesScreen() {
  const query = useIncentives();
  return (
    <ResultLayout
      title="Incentives"
      subtitle={query.data ? `${formatMonth(query.data.month, true)}${query.data.current ? ' so far' : ''}` : undefined}
      query={query}
    >
      {(data) => (
        <>
          <Card style={styles.card}>
            <Text variant="detail" color={colors.grey}>
              You have earned
            </Text>
            <Text variant="title">{formatMoney(Math.round(data.earned ?? 0))}</Text>
            {data.next_step ? (
              <Text variant="detailStrong" color={colors.blue}>
                {data.next_step.kind === 'target_bonus'
                  ? `Sell ${formatShortMoney(data.next_step.sell_more)} more for the ${formatMoney(data.next_step.amount)} bonus`
                  : `${plural(data.next_step.customers_more, 'more new customer')} for the ${formatMoney(data.next_step.amount)} bonus`}
              </Text>
            ) : null}
          </Card>

          {data.parts.length > 0 ? (
            <Section title="How it adds up">
              {data.parts.map((part) => {
                const { title, detail } = partRow(part);
                return (
                  <InfoRow
                    key={part.kind}
                    lead={<IconTile icon={part.earned ? 'coins' : 'target'} tone={part.earned ? 'green' : 'blue'} />}
                    title={title}
                    detail={detail}
                    actions={
                      <View style={styles.amount}>
                        <Text variant="row">{formatMoney(Math.round(part.amount))}</Text>
                        <Text variant="detailStrong" color={part.earned ? colors.green : colors.grey}>
                          {part.earned ? 'Earned' : 'Not yet'}
                        </Text>
                      </View>
                    }
                  />
                );
              })}
            </Section>
          ) : (
            <Card style={styles.card}>
              <Text variant="detail" color={colors.grey}>
                Your incentive plan is not set up yet. Ask your manager.
              </Text>
            </Card>
          )}

          {data.payouts.length > 0 ? (
            <Section title="Paid before">
              {data.payouts.map((payout) => (
                <InfoRow
                  key={payout.month}
                  lead={<IconTile icon="gift" />}
                  title={formatMonth(payout.month, true)}
                  detail={payout.status === 'Paid' && payout.paid_on ? `Paid ${formatDay(payout.paid_on)}` : 'Not paid yet'}
                  actions={<Text variant="row">{formatMoney(Math.round(payout.amount))}</Text>}
                />
              ))}
            </Section>
          ) : null}
        </>
      )}
    </ResultLayout>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.xl, gap: space.sm },
  amount: { alignItems: 'flex-end', paddingRight: 4 },
});
