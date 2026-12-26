import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BottomBar } from '@/components/BottomBar';
import { RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Bone, LoadingRows } from '@/components/Loading';
import { Notice } from '@/components/Notice';
import { ProblemView } from '@/components/ProblemView';
import { Text } from '@/components/Text';
import { TextButton } from '@/components/TextButton';
import { fileSource } from '@/lib/api';
import { colors, radius, size, space } from '@/theme';

import { AboutTab } from './AboutTab';
import { InsightsTab } from './InsightsTab';
import { Switch } from './parts';
import { InvoiceLine, InvoicesSummaryTiles, OrderLine, OrdersSummaryTiles } from './TransactionRows';
import {
  type InvoiceRow,
  type OrderRow,
  type TransactionType,
  useCustomerOverview,
  useCustomerTransactions,
} from './useCustomerDetail';

type Tab = 'about' | 'insights' | 'transactions';

const TABS: { id: Tab; label: string }[] = [
  { id: 'about', label: 'About' },
  { id: 'insights', label: 'Insights' },
  { id: 'transactions', label: 'Transactions' },
];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/customers'));

export function CustomerScreen() {
  const { id, name: passedName } = useLocalSearchParams<{ id: string; name?: string }>();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('about');
  const [type, setType] = useState<TransactionType>('orders');
  const [pulling, setPulling] = useState(false);

  const overview = useCustomerOverview(id);
  const transactions = useCustomerTransactions(id, type, tab === 'transactions');
  const data = overview.data;
  const name = data?.customer.customer_name ?? passedName ?? id;

  if (overview.error && !data) {
    return (
      <ProblemView
        error={overview.error}
        retrying={overview.isFetching}
        onRetry={() => overview.refetch()}
        lead={<RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />}
      />
    );
  }

  const refresh = async () => {
    setPulling(true);
    await Promise.all([overview.refetch(), tab === 'transactions' ? transactions.refetch() : null]);
    setPulling(false);
  };

  const txn = transactions.data;
  // The list holds transaction rows only on that tab; the other tabs live in the header.
  const rows: (OrderRow | InvoiceRow)[] = tab === 'transactions' && txn?.type === type ? txn.rows : [];

  return (
    <View style={styles.screen}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.name}
        renderItem={({ item, index }) => {
          const edge = { first: index === 0, last: index === rows.length - 1 };
          return type === 'orders' ? (
            <OrderLine row={item as OrderRow} {...edge} />
          ) : (
            <InvoiceLine row={item as InvoiceRow} {...edge} />
          );
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <Banner top={insets.top} />
            <View style={styles.identity}>
              <View style={styles.logo}>
                <Avatar name={name} source={fileSource(data?.customer.image ?? null)} size={68} />
              </View>
              <View style={styles.names}>
                <Text variant="heading" accessibilityRole="header" numberOfLines={2}>
                  {name}
                </Text>
                {data ? (
                  <Text variant="detail" color={colors.grey}>
                    {[data.customer.customer_since && `Customer since ${data.customer.customer_since}`, data.customer.territory]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                ) : (
                  <Bone width={140} height={14} />
                )}
              </View>
            </View>

            <Tabs value={tab} onChange={setTab} />

            {overview.isRefetchError && <Notice text="Could not refresh. This is what we loaded before." />}

            {tab !== 'transactions' &&
              (data ? (
                tab === 'about' ? (
                  <AboutTab about={data.about} />
                ) : (
                  <InsightsTab insights={data.insights} />
                )
              ) : (
                <TabLoading />
              ))}

            {tab === 'transactions' && (
              <View style={styles.txnHeader}>
                <Switch
                  label="Transactions shown"
                  value={type}
                  onChange={setType}
                  options={[
                    { id: 'orders', label: 'Orders' },
                    { id: 'invoices', label: 'Invoices' },
                  ]}
                />
                {txn?.type === type &&
                  (txn.type === 'orders' ? (
                    <OrdersSummaryTiles summary={txn.summary} />
                  ) : (
                    <InvoicesSummaryTiles summary={txn.summary} />
                  ))}
                {transactions.error && !transactions.isFetchNextPageError && (
                  <View style={styles.txnProblem}>
                    <Notice
                      text={
                        transactions.error.kind === 'offline'
                          ? 'No internet. Check your connection.'
                          : `Could not load ${type}.`
                      }
                    />
                    <TextButton label="Try again" onPress={() => transactions.refetch()} />
                  </View>
                )}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          tab !== 'transactions' ? undefined : transactions.isPending || txn?.type !== type ? (
            transactions.error ? undefined : (
              <LoadingRows />
            )
          ) : (
            <Card style={styles.none}>
              <Text variant="detail" color={colors.grey}>
                {type === 'orders' ? 'No orders yet.' : 'No invoices yet.'}
              </Text>
            </Card>
          )
        }
        ListFooterComponent={
          tab === 'transactions' ? (
            <Footer
              loading={transactions.isFetchingNextPage}
              failed={transactions.isFetchNextPageError}
              onRetry={() => transactions.fetchNextPage()}
            />
          ) : undefined
        }
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (
            tab === 'transactions' &&
            transactions.hasNextPage &&
            !transactions.isFetching &&
            !transactions.isFetchNextPageError
          ) {
            transactions.fetchNextPage();
          }
        }}
        refreshControl={
          <RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.blue} colors={[colors.blue]} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      />
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
      </BottomBar>
    </View>
  );
}

function Banner({ top }: { top: number }) {
  return <View style={[styles.banner, { height: 110 + top }]} />;
}

function Tabs({ value, onChange }: { value: Tab; onChange: (tab: Tab) => void }) {
  return (
    <View accessibilityRole="tablist" style={styles.tabs}>
      {TABS.map((tab) => {
        const on = tab.id === value;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(tab.id)}
            style={styles.tab}
          >
            <View style={[styles.tabLabel, on && styles.tabOn]}>
              <Text variant="control" color={on ? colors.blue : colors.grey}>
                {tab.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

function TabLoading() {
  return (
    <View accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={styles.loading}>
      <Card style={styles.loadingCard}>
        <Bone width="45%" height={22} />
        <Bone width="100%" height={10} />
        <Bone width="70%" height={14} />
      </Card>
      <Card style={styles.loadingCard}>
        <Bone width="60%" height={16} />
        <Bone width="40%" height={14} />
        <Bone width="75%" height={16} />
        <Bone width="35%" height={14} />
      </Card>
    </View>
  );
}

type FooterProps = { loading: boolean; failed: boolean; onRetry: () => void };

function Footer({ loading, failed, onRetry }: FooterProps) {
  if (failed && !loading) {
    return (
      <Pressable accessibilityRole="button" onPress={onRetry} style={styles.footer}>
        <Text variant="control" color={colors.blue}>
          Could not load more. Try again
        </Text>
      </Pressable>
    );
  }
  return loading ? (
    <View accessible accessibilityLabel="Loading more" style={styles.footer}>
      <Bone width={110} height={14} />
    </View>
  ) : null;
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
  header: { gap: space.md, paddingBottom: space.md },
  banner: { marginHorizontal: -space.xl, backgroundColor: colors.paleBlue },
  identity: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.xs },
  logo: { marginTop: -40, padding: 4, borderRadius: 22, backgroundColor: colors.mist, alignSelf: 'flex-start' },
  names: { flex: 1, minWidth: 0, gap: 2, paddingTop: 2 },
  tabs: { flexDirection: 'row', gap: 22, paddingHorizontal: space.xs },
  tab: { minHeight: size.touch, justifyContent: 'center' },
  tabLabel: { paddingVertical: 5, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.blue },
  txnHeader: { gap: space.md },
  txnProblem: { gap: space.xs },
  none: { paddingVertical: 18, paddingHorizontal: space.xl },
  loading: { gap: space.md },
  loadingCard: { padding: space.xl, gap: space.md, borderRadius: radius.card },
  footer: { minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
});
