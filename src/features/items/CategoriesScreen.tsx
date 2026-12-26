import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { IconTile } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { ResultLayout } from '@/features/results/ResultLayout';
import { fileSource } from '@/lib/api';
import { plural } from '@/lib/format';
import { colors, space } from '@/theme';

import { useCategories } from './useItems';

const open = (group?: string) => router.push({ pathname: '/item-list', params: group ? { group } : {} });

export function CategoriesScreen() {
  const query = useCategories();
  return (
    <ResultLayout
      title="Categories"
      subtitle={query.data ? plural(query.data.data.length, 'group') : undefined}
      query={query}
    >
      {(data) => (
        <>
          <Card style={styles.list}>
            <Row title="All items" detail="Every item you can sell" onPress={() => open()} lead={<IconTile icon="items" />} />
            {data.data.map((category) => (
              <Row
                key={category.item_group}
                title={category.item_group}
                detail={
                  category.sub_groups.length
                    ? category.sub_groups.join(', ')
                    : plural(category.item_count, 'item')
                }
                lead={<Avatar name={category.item_group} source={fileSource(category.image)} size={48} />}
                onPress={() => open(category.item_group)}
              />
            ))}
          </Card>
          {data.offers_running > 0 ? (
            <Card style={styles.offers}>
              <IconTile icon="tag" tone="green" />
              <View style={styles.text}>
                <Text variant="row">Offers</Text>
                <Text variant="detail" color={colors.grey}>
                  {plural(data.offers_running, 'offer')} running now
                </Text>
              </View>
            </Card>
          ) : null}
        </>
      )}
    </ResultLayout>
  );
}

type RowProps = { title: string; detail: string; lead: ReactNode; onPress: () => void };

function Row({ title, detail, lead, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {lead}
      <View style={styles.text}>
        <Text variant="row" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="detail" color={colors.grey} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <Icon name="chevron" size={20} color={colors.grey} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: space.md, gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, minHeight: 64 },
  pressed: { opacity: 0.6 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  offers: { padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md },
});
