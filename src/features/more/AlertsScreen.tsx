import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { Button, RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { LoadingRows } from '@/components/Loading';
import { Message } from '@/components/Message';
import { ProblemView } from '@/components/ProblemView';
import { Text } from '@/components/Text';
import { goBack } from '@/features/results/ResultLayout';
import { type Alert, useAlerts } from '@/features/results/useResults';
import { apiPost } from '@/lib/api';
import { formatDay } from '@/lib/format';
import { colors, size, space } from '@/theme';

export function AlertsScreen() {
  const insets = useSafeAreaInsets();
  const alerts = useAlerts();
  const client = useQueryClient();
  const [pulling, setPulling] = useState(false);
  const markAll = useMutation({
    mutationFn: () => apiPost('sales_rep.api.alerts.mark_read', { all: 1 }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['alerts'] });
      client.invalidateQueries({ queryKey: ['home'] }); // the bell badge
    },
  });

  if (alerts.error && !alerts.data) {
    return (
      <ProblemView
        error={alerts.error}
        retrying={alerts.isFetching}
        onRetry={() => alerts.refetch()}
        lead={<RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />}
      />
    );
  }

  const rows = alerts.data?.rows ?? [];
  const unread = alerts.data?.unread ?? 0;

  return (
    <View style={styles.screen}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.name}
        renderItem={({ item, index }) => <AlertLine alert={item} first={index === 0} last={index === rows.length - 1} />}
        ListHeaderComponent={
          <View style={styles.title}>
            <Text variant="title" accessibilityRole="header">
              Alerts
            </Text>
            <Text variant="detail" color={colors.grey}>
              {unread ? `${unread} new` : 'All caught up'}
            </Text>
          </View>
        }
        ListEmptyComponent={
          alerts.isPending ? (
            <LoadingRows />
          ) : (
            <Message tone="calm" icon="bell" title="No alerts" detail="Approvals and updates about your orders show here." />
          )
        }
        onEndReachedThreshold={0.5}
        onEndReached={() => alerts.hasNextPage && !alerts.isFetching && alerts.fetchNextPage()}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={async () => {
              setPulling(true);
              await alerts.refetch();
              setPulling(false);
            }}
            tintColor={colors.blue}
            colors={[colors.blue]}
          />
        }
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      />
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
        {unread > 0 && (
          <Button
            label={markAll.isPending ? 'Marking…' : 'Mark all as read'}
            onPress={() => markAll.mutate()}
            disabled={markAll.isPending}
          />
        )}
      </BottomBar>
    </View>
  );
}

function AlertLine({ alert, first, last }: { alert: Alert; first: boolean; last: boolean }) {
  return (
    <Card style={[styles.card, !first && styles.notFirst, !last && styles.notLast]}>
      <View accessible style={[styles.row, !first && styles.line]}>
        <View style={[styles.dot, !alert.read && styles.dotNew]} />
        <View style={styles.text}>
          <Text variant={alert.read ? 'body' : 'row'}>{alert.subject || 'Update'}</Text>
          <Text variant="detail" color={colors.grey}>
            {[formatDay(alert.created), alert.document_name].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
  },
  title: { gap: 4, paddingHorizontal: space.xs, paddingBottom: space.lg },
  card: { paddingHorizontal: space.xl },
  notFirst: { borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  notLast: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  line: { borderTopWidth: 1, borderTopColor: colors.rowLine },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotNew: { backgroundColor: colors.blue },
  text: { flex: 1, minWidth: 0, gap: 2 },
});
