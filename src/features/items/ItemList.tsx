import { type ReactElement, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { Bone, LoadingRows } from '@/components/Loading';
import { Notice } from '@/components/Notice';
import { Text } from '@/components/Text';
import { colors, size, space } from '@/theme';

import { ItemRowView } from './ItemRowView';
import { type ListKind, type ListParams, useItemList } from './useItems';

type Props = {
  kind: ListKind;
  params: ListParams;
  header: ReactElement;
  emptyText: string;
  /** Space at the top (status bar) and bottom (floating controls). */
  paddingTop: number;
  paddingBottom: number;
};

/** One paged list of items: loads more as you scroll, pull to refresh. */
export function ItemList({ kind, params, header, emptyText, paddingTop, paddingBottom }: Props) {
  const list = useItemList(kind, params);
  const [pulling, setPulling] = useState(false);
  const rows = list.data?.rows ?? [];

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.item_code}
      renderItem={({ item, index }) => (
        <ItemRowView row={item} kind={kind} first={index === 0} last={index === rows.length - 1} />
      )}
      ListHeaderComponent={
        <View style={styles.header}>
          {header}
          {list.error ? (
            <View style={styles.problem}>
              <Notice text={list.error.kind === 'offline' ? 'No internet. Check your connection.' : 'Could not load items.'} />
              <Pressable accessibilityRole="button" onPress={() => list.refetch()} style={styles.retry}>
                <Text variant="control" color={colors.blue}>
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        list.isPending ? (
          <LoadingRows />
        ) : list.error ? undefined : (
          <Card style={styles.none}>
            <Text variant="detail" color={colors.grey}>
              {emptyText}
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
      contentContainerStyle={[styles.content, { paddingTop, paddingBottom }]}
    />
  );
}

/** "42 items" under a title, from the same cached query the list uses. */
export function useItemCount(kind: ListKind, params: ListParams) {
  return useItemList(kind, params).data?.total;
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.xl },
  header: { gap: space.md, paddingBottom: space.md },
  problem: { gap: space.xs },
  retry: { minHeight: size.touch, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: space.xs },
  none: { paddingVertical: 18, paddingHorizontal: space.xl },
  footer: { minHeight: size.touch, alignItems: 'center', justifyContent: 'center' },
});
