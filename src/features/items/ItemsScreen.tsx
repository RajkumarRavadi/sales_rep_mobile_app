import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { BottomMenu } from '@/components/BottomMenu';
import { CartBar } from '@/features/cart/CartControls';
import { RoundButton } from '@/components/Button';
import { SearchField } from '@/components/Field';
import { Text } from '@/components/Text';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { plural } from '@/lib/format';
import { useDebounced } from '@/lib/useDebounced';
import { colors, size, space } from '@/theme';

import { ItemList, useItemCount } from './ItemList';
import type { ListKind } from './useItems';

const TABS: { id: ListKind; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'overstock', label: 'Overstock' },
  { id: 'low', label: 'Low' },
  { id: 'soon', label: 'Soon' },
  { id: 'all', label: 'All' },
];

const HINTS: Record<Exclude<ListKind, 'all'>, string> = {
  top: 'Most sold this month',
  overstock: 'Offer these first',
  low: 'Check before you promise',
  soon: 'Tell your customers now',
};

const EMPTY: Record<ListKind, string> = {
  top: 'Nothing sold yet this month.',
  overstock: 'No item has more stock than it sells.',
  low: 'No item is running low.',
  soon: 'Nothing is on its way.',
  all: 'No items found.',
};

export function ItemsScreen() {
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<ListKind>('top');
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState('');
  const typed = text.trim();
  const settled = useDebounced(typed, 300);
  const search = typed && settled;

  // Searching looks through all items, by name, code or barcode.
  const listKind: ListKind = search ? 'all' : kind;
  const params = search ? { search } : {};
  const total = useItemCount(listKind, params);

  const closeSearch = () => {
    setSearching(false);
    setText('');
  };
  useEffect(() => {
    if (!searching) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSearch();
      return true;
    });
    return () => subscription.remove();
  }, [searching]);

  const hint = search
    ? total != null
      ? `${plural(total, 'item')} found`
      : 'Searching…'
    : kind === 'all'
      ? total != null
        ? plural(total, 'item')
        : ' '
      : HINTS[kind];

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ItemList
        kind={listKind}
        params={params}
        emptyText={search ? 'Nothing found. Try another word.' : EMPTY[kind]}
        paddingTop={Math.max(size.screenTop, insets.top + space.sm)}
        paddingBottom={space.xl}
        header={
          <>
            <View style={styles.titleRow}>
              <View style={styles.title}>
                <Text variant="title" accessibilityRole="header">
                  Items
                </Text>
                <Text variant="detail" color={colors.grey}>
                  {hint}
                </Text>
              </View>
              {!searching && (
                <>
                  <RoundButton icon="search" accessibilityLabel="Search items" onPress={() => setSearching(true)} />
                  <RoundButton icon="grid" accessibilityLabel="Categories" onPress={() => router.push('/categories')} />
                </>
              )}
            </View>
            {!search && <UnderlineTabs tabs={TABS} value={kind} onChange={setKind} />}
          </>
        }
      />
      {searching ? (
        <BottomBar>
          <SearchField
            placeholder="Name, code or barcode"
            value={text}
            onChangeText={setText}
            maxLength={100}
            autoFocus
          />
          <RoundButton icon="close" accessibilityLabel="Close search" onPress={closeSearch} />
        </BottomBar>
      ) : (
        <>
          <CartBar />
          <BottomMenu current="items" />
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  title: { flex: 1, minWidth: 0, gap: 3 },
});
