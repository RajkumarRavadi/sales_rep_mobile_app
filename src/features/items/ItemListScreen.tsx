import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch as Toggle, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBar } from '@/components/BottomBar';
import { CartBar } from '@/features/cart/CartControls';
import { Button, RoundButton } from '@/components/Button';
import { Text } from '@/components/Text';
import { UnderlineTabs } from '@/components/UnderlineTabs';
import { goBack } from '@/features/results/ResultLayout';
import { plural } from '@/lib/format';
import { colors, radius, size, space } from '@/theme';

import { ItemList, useItemCount } from './ItemList';
import { type ListParams, useCategories } from './useItems';

const SORTS = [
  { id: 'name', label: 'Name' },
  { id: 'price_low', label: 'Low price' },
  { id: 'price_high', label: 'High price' },
  { id: 'stock', label: 'Most stock' },
  { id: 'newest', label: 'Newest' },
] as const;

const ALL = '__all__';

export function ItemListScreen() {
  const insets = useSafeAreaInsets();
  const { group: start } = useLocalSearchParams<{ group?: string }>();
  const [group, setGroup] = useState<string>(start || ALL);
  const [sort, setSort] = useState<string>('name');
  const [inStock, setInStock] = useState(false);
  const [withOffer, setWithOffer] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const categories = useCategories();

  const params: ListParams = {
    item_group: group === ALL ? undefined : group,
    sort,
    in_stock: inStock,
    with_offer: withOffer,
  };
  const total = useItemCount('all', params);
  const tabs = [{ id: ALL, label: 'All' }, ...(categories.data?.data ?? []).map((c) => ({ id: c.item_group, label: c.item_group }))];
  const filtersOn = (inStock ? 1 : 0) + (withOffer ? 1 : 0) + (sort !== 'name' ? 1 : 0);

  return (
    <View style={styles.screen}>
      <ItemList
        kind="all"
        params={params}
        emptyText="Nothing matches. Change the filter."
        paddingTop={Math.max(size.screenTop, insets.top + space.sm)}
        paddingBottom={space.xl}
        header={
          <>
            <View style={styles.titleRow}>
              <View style={styles.title}>
                <Text variant="title" accessibilityRole="header" numberOfLines={1}>
                  {group === ALL ? 'All items' : group}
                </Text>
                <Text variant="detail" color={colors.grey}>
                  {total != null ? plural(total, 'item') : ' '}
                </Text>
              </View>
              <RoundButton
                icon="sliders"
                accessibilityLabel={filtersOn ? `Sort and filter, ${filtersOn} on` : 'Sort and filter'}
                onPress={() => setFiltering(true)}
              />
            </View>
            {tabs.length > 1 && <UnderlineTabs tabs={tabs} value={group} onChange={setGroup} />}
          </>
        }
      />
      <CartBar />
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
        <RoundButton icon="search" accessibilityLabel="Search items" onPress={() => router.navigate('/items')} />
      </BottomBar>

      <Modal visible={filtering} transparent animationType="slide" onRequestClose={() => setFiltering(false)}>
        <Pressable accessibilityLabel="Close filter" style={styles.backdrop} onPress={() => setFiltering(false)} />
        <View style={[styles.sheet, { paddingBottom: Math.max(space.xl, insets.bottom + space.sm) }]}>
          <View style={styles.sheetTop}>
            <Text variant="heading" accessibilityRole="header">
              Sort and filter
            </Text>
            <RoundButton icon="close" accessibilityLabel="Close filter" onPress={() => setFiltering(false)} />
          </View>
          <Text variant="label" color={colors.grey}>
            SORT BY
          </Text>
          <View style={styles.sorts}>
            {SORTS.map((option) => {
              const on = option.id === sort;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setSort(option.id)}
                  style={[styles.sort, on && styles.sortOn]}
                >
                  <Text variant="control" color={on ? colors.white : colors.black}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <FilterRow label="In stock" value={inStock} onChange={setInStock} />
          <FilterRow label="With an offer" value={withOffer} onChange={setWithOffer} />
          <Button label={total != null ? `Show ${plural(total, 'item')}` : 'Show items'} onPress={() => setFiltering(false)} />
        </View>
      </Modal>
    </View>
  );
}

function FilterRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.filter}>
      <Text variant="row">{label}</Text>
      <Toggle
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.blue, false: colors.fieldLine }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  title: { flex: 1, minWidth: 0, gap: 3 },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,10,10,0.35)' },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    padding: space.xl,
    gap: space.lg,
  },
  sheetTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sorts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  sort: {
    minHeight: size.touch,
    paddingHorizontal: space.lg,
    borderRadius: radius.round,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.fieldLine,
  },
  sortOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  filter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: size.touch },
});
