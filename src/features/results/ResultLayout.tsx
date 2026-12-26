import type { UseQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Bone } from '@/components/Loading';
import { Notice } from '@/components/Notice';
import { ProblemView } from '@/components/ProblemView';
import { Text } from '@/components/Text';
import type { ApiError } from '@/lib/api';
import { colors, size, space } from '@/theme';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

type Props<T> = {
  title: string;
  subtitle?: string;
  query: UseQueryResult<T, ApiError>;
  /** Drawn once data has loaded. */
  children: (data: T) => ReactNode;
  /** Extra buttons next to Back in the bottom bar. */
  actions?: ReactNode;
};

/** Page with a title, pull to refresh, loading and problem states, and a Back button. */
export function ResultLayout<T extends object>({ title, subtitle, query, children, actions }: Props<T>) {
  const insets = useSafeAreaInsets();
  const [pulling, setPulling] = useState(false);

  if (query.error && !query.data) {
    return (
      <ProblemView
        error={query.error}
        retrying={query.isFetching}
        onRetry={() => query.refetch()}
        lead={<RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />}
      />
    );
  }

  // Responses for a user without a Sales Person carry a warning instead of data.
  const warning = (query.data as { warning?: string } | undefined)?.warning;

  const refresh = async () => {
    setPulling(true);
    await query.refetch();
    setPulling(false);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.blue} colors={[colors.blue]} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      >
        <View style={styles.title}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="detail" color={colors.grey}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {query.isRefetchError ? <Notice text="Could not refresh. Showing what we loaded before." /> : null}
        {warning ? <Notice text={warning} /> : null}
        {query.data ? (warning ? null : children(query.data)) : <PageLoading />}
      </ScrollView>
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
        {actions}
      </BottomBar>
    </View>
  );
}

function PageLoading() {
  return (
    <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={styles.loading}>
      <Card style={styles.card}>
        <Bone width="55%" height={22} />
        <Bone width="100%" height={120} />
      </Card>
      <Card style={styles.card}>
        <Bone width="70%" height={16} />
        <Bone width="45%" height={16} />
        <Bone width="60%" height={16} />
      </Card>
    </View>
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
    gap: space.md,
  },
  title: { gap: 4, paddingHorizontal: space.xs, marginBottom: space.xs },
  loading: { gap: space.md },
  card: { padding: space.xl, gap: space.md },
});
