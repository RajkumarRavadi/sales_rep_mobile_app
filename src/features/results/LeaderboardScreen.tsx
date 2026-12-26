import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { formatMonth, formatShortMoney } from '@/lib/format';
import { colors, radius, space } from '@/theme';

import { ResultLayout } from './ResultLayout';
import { useLeaderboard } from './useResults';

const ordinal = (n: number) => {
  const rest = n % 100;
  if (rest >= 11 && rest <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

export function LeaderboardScreen() {
  const query = useLeaderboard();
  const data = query.data;
  return (
    <ResultLayout
      title="Leaderboard"
      subtitle={data ? [data.team, formatMonth(data.month, true)].filter(Boolean).join(', ') : undefined}
      query={query}
    >
      {(board) => (
        <>
          {board.rank ? (
            <Card style={styles.card}>
              <Text variant="title">
                {ordinal(board.rank)} of {board.size}
              </Text>
              <Text variant="detail" color={colors.grey}>
                {board.gap_to_next != null
                  ? `${formatShortMoney(board.gap_to_next)} behind ${ordinal(board.rank - 1)} place`
                  : 'You are at the top. Keep it up!'}
              </Text>
            </Card>
          ) : null}
          <Card style={styles.list}>
            {board.rows.map((row) => (
              <View
                key={row.sales_person}
                accessible
                accessibilityLabel={`${ordinal(row.rank)}, ${row.is_you ? 'you' : row.sales_person}, ${formatShortMoney(row.sold)}${row.percent != null ? `, ${row.percent} percent of target` : ''}`}
                style={[styles.row, row.is_you && styles.you]}
              >
                <View style={[styles.rank, row.rank <= 3 && styles.rankTop]}>
                  <Text variant="detailStrong" color={row.rank <= 3 ? colors.white : colors.grey}>
                    {row.rank}
                  </Text>
                </View>
                <Text variant="row" numberOfLines={1} style={styles.name}>
                  {row.is_you ? 'You' : row.sales_person}
                </Text>
                <View style={styles.numbers}>
                  <Text variant="row">{formatShortMoney(row.sold)}</Text>
                  <Text variant="detail" color={colors.grey}>
                    {row.percent != null ? `${row.percent}%` : 'no target'}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
          <Text variant="detail" color={colors.grey} style={styles.note}>
            Percent of each rep's own target.
          </Text>
        </>
      )}
    </ResultLayout>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.xl, gap: 2 },
  list: { paddingVertical: space.sm, paddingHorizontal: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: 16 },
  you: { backgroundColor: colors.lightBlue },
  rank: {
    width: 32,
    height: 32,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mist,
  },
  rankTop: { backgroundColor: colors.blue },
  name: { flex: 1, minWidth: 0 },
  numbers: { alignItems: 'flex-end' },
  note: { paddingHorizontal: space.xs },
});
