import { useEffect, useRef, useState } from 'react';
import { BackHandler, FlatList, KeyboardAvoidingView, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { BottomMenu } from '@/components/BottomMenu';
import { Button, RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { SearchField } from '@/components/Field';
import { Bone, LoadingRows } from '@/components/Loading';
import { Message } from '@/components/Message';
import { Notice } from '@/components/Notice';
import { Text } from '@/components/Text';
import type { ApiError } from '@/lib/api';
import { formatCount, plural } from '@/lib/format';
import { useDebounced } from '@/lib/useDebounced';
import { colors, size, space } from '@/theme';

import { CustomerRow } from './CustomerRow';
import { FilterPill } from './FilterPill';
import { type Customer, type CustomerFilters, useCustomers } from './useCustomers';

const SEARCH_DELAY_MS = 300;
const SEARCH_MAX_LENGTH = 100;

export function CustomersScreen() {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Customer>>(null);
  const [list, setList] = useState<CustomerFilters['list']>('mine');
  const [overdue, setOverdue] = useState(false);
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState('');
  const [pulling, setPulling] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const typed = text.trim();
  const settled = useDebounced(typed, SEARCH_DELAY_MS);
  // Clearing the box should not wait.
  const search = typed && settled;
  const customers = useCustomers({ list, overdue, search });
  const { data, error, isPending } = customers;

  if (data && !loadedOnce) setLoadedOnce(true);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [list, overdue, search]);

  const closeSearch = () => {
    setSearching(false);
    setText('');
  };

  // The Android back button closes search before it leaves the screen.
  useEffect(() => {
    if (!searching) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSearch();
      return true;
    });
    return () => subscription.remove();
  }, [searching]);

  // Swipe left for All, right for Mine.
  const swipe = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-20, 20],
    failOffsetY: [-15, 15],
    onDeactivate: ({ translationX, translationY }) => {
      if (Math.abs(translationX) > 50 && Math.abs(translationX) > 2 * Math.abs(translationY)) {
        setList(translationX < 0 ? 'all' : 'mine');
      }
    },
  });

  const refresh = async () => {
    setPulling(true);
    await customers.refetch();
    setPulling(false);
  };

  if (error && (!data || error.kind === 'signedOut')) {
    return <ProblemView error={error} retrying={customers.isFetching} onRetry={() => customers.refetch()} />;
  }

  const rows = data?.rows ?? [];
  const firstLoad = isPending && !loadedOnce;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <GestureDetector gesture={swipe}>
        <View style={styles.list}>
          <FlatList
            ref={listRef}
            data={rows}
            keyExtractor={(row) => row.customer}
            renderItem={({ item, index }) => (
              <CustomerRow customer={item} first={index === 0} last={index === rows.length - 1} />
            )}
            ListHeaderComponent={
              <View style={[styles.header, firstLoad && styles.headerLoading]}>
                {firstLoad ? (
                  <TitleLoading />
                ) : (
                  <Title hint={data && (overdue ? `${formatCount(data.total)} overdue` : plural(data.total, 'customer'))} />
                )}
                {customers.isRefetchError && error && <Notice text={staleListText(error)} />}
              </View>
            }
            ListEmptyComponent={
              isPending ? (
                <LoadingRows />
              ) : (
                <NoCustomers list={list} filtered={overdue || !!search} warning={data?.warning} />
              )
            }
            ListFooterComponent={
              <Footer
                loading={customers.isFetchingNextPage}
                failed={customers.isFetchNextPageError}
                onRetry={() => customers.fetchNextPage()}
              />
            }
            onEndReachedThreshold={0.5}
            onEndReached={() => {
              if (customers.hasNextPage && !customers.isFetching && !customers.isFetchNextPageError) {
                customers.fetchNextPage();
              }
            }}
            refreshControl={
              <RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.blue} colors={[colors.blue]} />
            }
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.content,
              {
                paddingTop: Math.max(size.screenTop, insets.top + space.sm),
                // Room for the last row to clear the floating filters.
                paddingBottom: searching ? space.xl : space.lg + size.touch + space.xl,
              },
            ]}
          />
          {!searching && !firstLoad && (
            <FilterPill
              list={list}
              overdue={overdue}
              onList={setList}
              onOverdue={() => setOverdue(!overdue)}
              onSearch={() => setSearching(true)}
            />
          )}
        </View>
      </GestureDetector>

      {searching ? (
        <BottomBar>
          <SearchField
            placeholder="Search customers"
            value={text}
            onChangeText={setText}
            maxLength={SEARCH_MAX_LENGTH}
            autoFocus
          />
          <RoundButton icon="close" accessibilityLabel="Close search" onPress={closeSearch} />
        </BottomBar>
      ) : (
        <BottomMenu current="customers" />
      )}
    </KeyboardAvoidingView>
  );
}

function Title({ hint }: { hint?: string }) {
  return (
    <View style={styles.titleRow}>
      <View style={styles.title}>
        <Text variant="title" accessibilityRole="header">
          Customers
        </Text>
        <View style={styles.hint}>
          {hint ? (
            <Text variant="detail" color={colors.grey}>
              {hint}
            </Text>
          ) : (
            <Bone width={110} height={14} />
          )}
        </View>
      </View>
      <RoundButton icon="addCustomer" accessibilityLabel="Add a customer" />
    </View>
  );
}

function TitleLoading() {
  return (
    <View style={styles.titleLoading}>
      <Bone width={150} height={30} radius={10} />
      <Bone width={110} height={14} />
    </View>
  );
}

type NoCustomersProps = { list: CustomerFilters['list']; filtered: boolean; warning?: string };

function NoCustomers({ list, filtered, warning }: NoCustomersProps) {
  if (filtered && !warning) {
    return (
      <Card style={styles.noneFound}>
        <Text variant="detail" color={colors.grey}>
          No customers found.
        </Text>
      </Card>
    );
  }
  const detail = list === 'mine' ? 'Customers assigned to you will show here.' : 'Your customers will show here.';
  return <Message tone="calm" icon="customers" title="No customers yet" detail={warning ?? detail} />;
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

const staleListText = (error: ApiError) =>
  error.kind === 'offline'
    ? 'No internet. This is the last list we loaded.'
    : 'Could not refresh. This is the last list we loaded.';

const problems = {
  offline: {
    icon: 'offline',
    title: 'No internet',
    detail: 'Check your connection and try again.',
  },
  failed: {
    icon: 'warning',
    title: 'Something went wrong',
    detail: 'Nothing is lost. Try again, or call support if it keeps happening.',
  },
  notAllowed: {
    icon: 'warning',
    title: 'Not allowed',
    detail: 'Your account cannot see customers. Ask your manager.',
  },
  // The sign in screen will take over from this one.
  signedOut: {
    icon: 'warning',
    title: 'Sign in again',
    detail: 'You are signed out of this phone.',
  },
} as const;

type ProblemViewProps = { error: ApiError; retrying: boolean; onRetry: () => void };

function ProblemView({ error, retrying, onRetry }: ProblemViewProps) {
  const { icon, title, detail } = problems[error.kind] ?? problems.failed;
  return (
    <View style={styles.screen}>
      <Message icon={icon} title={title} detail={error.serverMessage ?? detail} />
      {error.kind !== 'signedOut' && (
        <BottomBar>
          <Button icon="retry" label="Try again" onPress={onRetry} disabled={retrying} />
        </BottomBar>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  list: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    paddingHorizontal: space.xl,
  },
  header: { gap: space.lg, paddingBottom: space.lg },
  headerLoading: { paddingBottom: space.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xs },
  title: { flex: 1, minWidth: 0 },
  hint: { minHeight: 18.2, marginTop: 3, justifyContent: 'center' },
  titleLoading: { gap: 10, paddingHorizontal: space.xs },
  noneFound: { paddingVertical: 18, paddingHorizontal: space.xl },
  footer: { minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
});
