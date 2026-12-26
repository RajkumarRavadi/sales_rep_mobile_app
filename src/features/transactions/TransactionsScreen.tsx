import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Switch } from '@/components/Blocks';
import { BottomBar } from '@/components/BottomBar';
import { RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { SearchField } from '@/components/Field';
import { Bone, LoadingRows } from '@/components/Loading';
import { Notice } from '@/components/Notice';
import { Text } from '@/components/Text';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { goBack } from '@/features/results/ResultLayout';
import { plural } from '@/lib/format';
import { useDebounced } from '@/lib/useDebounced';
import { colors, radius, size, space } from '@/theme';

import { TransactionRowView } from './TransactionRowView';
import { type DocState, KINDS, type Kind, type Scope, type TransactionRow, useTransactionList } from './useTransactions';

const SCOPES: { id: Scope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mine', label: 'Mine' },
];
const ANY = '';

/** Transactions (and, with state=draft, Drafts): a tab per kind, all or mine, status chips, search. */
export function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ state?: DocState; kind?: Kind; customer?: string; customer_name?: string }>();
  const state: DocState = params.state === 'draft' || params.state === 'cancelled' ? params.state : 'submitted';
  const listRef = useRef<FlatList<TransactionRow>>(null);
  const [kind, setKind] = useState<Kind>(params.kind ?? 'orders');
  const [scope, setScope] = useState<Scope>('all');
  const [status, setStatus] = useState<string>(ANY);
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState('');
  const [pulling, setPulling] = useState(false);
  const typed = text.trim();
  const settled = useDebounced(typed, 300);
  const search = typed && settled;

  const list = useTransactionList({ kind, scope, state, status, search, customer: params.customer });
  const rows = list.data?.rows ?? [];
  const firstLoad = list.isPending;

  const pickKind = (next: Kind) => {
    setKind(next);
    setStatus(ANY); // each tab has its own statuses
  };

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [kind, scope, status, search]);

  // The Android back button closes search before it leaves the screen.
  useEffect(() => {
    if (!searching) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setSearching(false);
      setText('');
      return true;
    });
    return () => sub.remove();
  }, [searching]);

  const title = state === 'draft' ? 'Drafts' : state === 'cancelled' ? 'Cancelled' : 'Transactions';
  const subtitle = params.customer_name
    ? params.customer_name
    : state === 'draft'
      ? 'Started but not placed'
      : scope === 'mine'
        ? 'Made by you or credited to you'
        : 'All your customers';
  // Drafts and cancelled lists hide their single status chip.
  const statuses = state === 'submitted' ? (list.data?.statuses ?? []).filter((s) => s.id !== 'draft' && s.id !== 'cancelled') : [];

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={(row) => `${row.doctype}/${row.name}`}
        renderItem={({ item }) => <TransactionRowView kind={kind} row={item} />}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.title}>
                <Text variant="title" accessibilityRole="header">
                  {title}
                </Text>
                <Text variant="detail" color={colors.grey} numberOfLines={1}>
                  {subtitle}
                  {list.data ? ` · ${plural(list.data.total, 'result')}` : ''}
                </Text>
              </View>
              {state === 'submitted' && !params.customer ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/transactions', params: { state: 'draft', kind } })}
                  style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
                >
                  <Text variant="control" color={colors.blue}>
                    Drafts
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.tabs}>
              <UnderlineTabs tabs={KINDS} value={kind} onChange={pickKind} />
            </View>
            {!params.customer ? <Switch options={SCOPES} value={scope} onChange={setScope} label="Whose transactions" /> : null}
            {statuses.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {[{ id: ANY, label: 'Any status' }, ...statuses].map((option) => {
                  const on = option.id === status;
                  return (
                    <Pressable
                      key={option.id || 'any'}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => setStatus(option.id)}
                      style={styles.chipTouch}
                    >
                      <View style={[styles.chip, on && styles.chipOn]}>
                        <Text variant="control" color={on ? colors.white : colors.black}>
                          {option.label}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
            {list.data?.warning && scope === 'mine' ? <Notice text={list.data.warning} /> : null}
            {list.error && !list.data ? (
              <Notice text={list.error.kind === 'offline' ? 'No internet. Check your connection.' : 'Could not load transactions.'} />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          firstLoad ? (
            <LoadingRows />
          ) : list.error ? undefined : (
            <Card style={styles.none}>
              <Text variant="detail" color={colors.grey}>
                {search || status ? 'Nothing matches. Change the search or filter.' : 'Nothing here yet.'}
              </Text>
            </Card>
          )
        }
        ListFooterComponent={
          list.isFetchingNextPage ? (
            <View accessible accessibilityLabel="Loading more" style={styles.footer}>
              <Bone width={110} height={14} />
            </View>
          ) : list.isFetchNextPageError ? (
            <Pressable accessibilityRole="button" onPress={() => list.fetchNextPage()} style={styles.footer}>
              <Text variant="control" color={colors.blue}>
                Could not load more. Try again
              </Text>
            </Pressable>
          ) : undefined
        }
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetching && !list.isFetchNextPageError) list.fetchNextPage();
        }}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={async () => {
              setPulling(true);
              await list.refetch();
              setPulling(false);
            }}
            tintColor={colors.blue}
            colors={[colors.blue]}
          />
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      />
      <BottomBar>
        {searching ? (
          <>
            <RoundButton
              icon="close"
              accessibilityLabel="Close search"
              onPress={() => {
                setSearching(false);
                setText('');
              }}
            />
            <View style={styles.searchBox}>
              <SearchField placeholder="Number or customer" value={text} onChangeText={setText} autoFocus maxLength={100} />
            </View>
          </>
        ) : (
          <>
            <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
            <RoundButton icon="search" accessibilityLabel="Search transactions" onPress={() => setSearching(true)} />
          </>
        )}
      </BottomBar>
    </View>
  );
}

const Gap = () => <View style={{ height: space.sm }} />;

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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xs },
  title: { flex: 1, minWidth: 0, gap: 3 },
  pill: {
    minHeight: size.touch,
    paddingHorizontal: space.xl,
    borderRadius: radius.round,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  tabs: { marginTop: -space.sm, marginBottom: -2 },
  chips: { gap: space.sm, paddingHorizontal: space.xs },
  chipTouch: { minHeight: size.touch, justifyContent: 'center' },
  chip: { height: 36, borderRadius: 18, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: colors.white },
  chipOn: { backgroundColor: colors.blue },
  none: { paddingVertical: 18, paddingHorizontal: space.xl },
  footer: { minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
  searchBox: { flex: 1 },
});
