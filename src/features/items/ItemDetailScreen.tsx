import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { IconTile, InfoRow, Section, StatTile, TileGrid } from '@/components/Blocks';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { CartButton } from '@/features/cart/CartControls';
import { ItemCartCard } from '@/features/cart/ItemCartCard';
import { ResultLayout } from '@/features/results/ResultLayout';
import { fileSource } from '@/lib/api';
import { formatCount, formatDay, formatMoney } from '@/lib/format';
import { colors, radius, space } from '@/theme';

import { ItemRowView } from './ItemRowView';
import { type ItemDetail, useItemDetail } from './useItems';

const qty = (n: number) => formatCount(Math.round(n));

export function ItemDetailScreen() {
  const { code, name } = useLocalSearchParams<{ code: string; name?: string }>();
  const query = useItemDetail(code);

  return (
    <ResultLayout
      title={query.data?.item.item_name ?? name ?? code}
      subtitle={`Code ${code}`}
      query={query}
      actions={<CartButton />}
    >
      {(data) => (
        <>
          <Top data={data} />
          <ItemCartCard data={data} />
          <Prices data={data} />
          <Stock data={data} />
          {data.offers.length > 0 ? (
            <Section title="Offers">
              {data.offers.map((offer, index) => (
                <InfoRow
                  key={`${offer.label}-${index}`}
                  lead={<IconTile icon="tag" tone="green" />}
                  title={offer.label}
                  detail={[offer.title, offer.until && `Until ${formatDay(offer.until)}`].filter(Boolean).join(' · ') || null}
                />
              ))}
            </Section>
          ) : null}
          {data.specs.length > 0 || data.item.description ? (
            <Section title="Details">
              {data.item.description ? (
                <Text variant="detail" color={colors.grey}>
                  {data.item.description}
                </Text>
              ) : null}
              {data.specs.map((spec) => (
                <View key={spec.label} accessible style={styles.spec}>
                  <Text variant="detail" color={colors.grey}>
                    {spec.label}
                  </Text>
                  <Text variant="detailStrong" style={styles.specValue}>
                    {spec.value}
                  </Text>
                </View>
              ))}
              {data.item.barcodes.length > 0 ? (
                <View style={styles.spec}>
                  <Text variant="detail" color={colors.grey}>
                    Barcode
                  </Text>
                  <Text variant="detailStrong" style={styles.specValue}>
                    {data.item.barcodes.join(', ')}
                  </Text>
                </View>
              ) : null}
            </Section>
          ) : null}
          {data.similar.length > 0 ? (
            <View style={styles.similar}>
              <Text variant="row" accessibilityRole="header" style={styles.similarTitle}>
                Similar items
              </Text>
              {data.similar.map((row, index) => (
                <ItemRowView key={row.item_code} row={row} kind="all" first={index === 0} last={index === data.similar.length - 1} />
              ))}
            </View>
          ) : null}
        </>
      )}
    </ResultLayout>
  );
}

function Top({ data }: { data: ItemDetail }) {
  const { item, price, sales } = data;
  return (
    <Card style={styles.top}>
      <View style={styles.topRow}>
        <Avatar name={item.item_name} source={fileSource(item.image)} size={68} />
        <View style={styles.topText}>
          {item.item_group ? (
            <View style={styles.chip}>
              <Text variant="label" color={colors.blue}>
                {item.item_group}
              </Text>
            </View>
          ) : null}
          {price ? (
            <View style={styles.price}>
              <Text variant="title">{formatMoney(price.offer_price ?? price.rate)}</Text>
              {price.offer_price != null ? (
                <Text variant="detail" color={colors.grey} style={styles.struck}>
                  {formatMoney(price.rate)}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text variant="row" color={colors.grey}>
              No price set
            </Text>
          )}
          <Text variant="detail" color={colors.grey}>
            {price ? `per ${price.uom}` : ''}
            {item.sales_uom && item.sales_uom !== item.stock_uom
              ? ` · sold in ${item.sales_uom}s of ${data.uoms.find((u) => u.uom === item.sales_uom)?.factor ?? '?'}`
              : ''}
            {price?.price_list ? ` · ${price.price_list}` : ''}
          </Text>
        </View>
      </View>
      {price?.offer ? (
        <View style={[styles.chip, styles.offerChip]}>
          <Text variant="detailStrong" color={colors.green}>
            {price.offer.label}
          </Text>
        </View>
      ) : null}
      <TileGrid>
        <StatTile icon="trend" value={qty(sales.sold_this_month)} label="sold this month" />
        <StatTile icon="person" value={qty(sales.my_sold_this_month)} label="sold by you" />
      </TileGrid>
    </Card>
  );
}

function Prices({ data }: { data: ItemDetail }) {
  if (data.prices.length === 0 && data.uoms.length <= 1) return null;
  return (
    <Section title="Prices and units">
      {data.prices.map((p) => (
        <View key={`${p.price_list}-${p.uom ?? ''}-${p.customer ?? ''}`} accessible style={styles.spec}>
          <Text variant="detail" color={colors.grey} style={styles.flex}>
            {p.price_list}
            {p.customer ? ` (for ${p.customer})` : ''}
          </Text>
          <Text variant="detailStrong">
            {formatMoney(p.rate)} / {p.uom ?? data.item.stock_uom}
          </Text>
        </View>
      ))}
      {data.uoms.length > 1 ? (
        <View style={styles.uoms}>
          {data.uoms.map((u) => (
            <View key={u.uom} style={[styles.uom, u.is_sales_uom && styles.uomSales]}>
              <Text variant="detailStrong" color={u.is_sales_uom ? colors.blue : colors.black}>
                1 {u.uom}
              </Text>
              <Text variant="label" color={colors.grey}>
                {u.is_stock_uom ? 'stock unit' : `= ${u.factor} ${data.item.stock_uom}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Section>
  );
}

function Stock({ data }: { data: ItemDetail }) {
  const { stock, incoming, item } = data;
  if (!item.is_stock_item) return null;
  const top = Math.max(...stock.by_warehouse.map((w) => w.actual), 1);
  return (
    <Section title={`Stock: ${qty(stock.total)} ${item.stock_uom}`}>
      {stock.by_warehouse.length === 0 ? (
        <Text variant="detail" color={colors.orange}>
          Out of stock in every warehouse.
        </Text>
      ) : (
        stock.by_warehouse.map((w) => (
          <View key={w.warehouse} accessible style={styles.warehouse}>
            <View style={styles.spec}>
              <Text variant="detail" color={colors.black} style={styles.flex}>
                {w.warehouse_name}
              </Text>
              <Text variant="detailStrong">{qty(w.actual)}</Text>
            </View>
            <ProgressBar value={w.actual / top} height={6} label={`${w.warehouse_name}, ${qty(w.actual)} in stock`} />
            {w.reserved > 0 ? (
              <Text variant="label" color={colors.grey}>
                {qty(w.reserved)} kept for open orders
              </Text>
            ) : null}
          </View>
        ))
      )}
      {incoming.map((line, index) => (
        <InfoRow
          key={`${line.purchase_order}-${index}`}
          lead={<IconTile icon="truck" tone={line.late ? 'orange' : 'blue'} />}
          title={`${qty(line.qty)} ${item.stock_uom} coming`}
          detail={line.expected_on ? `${line.late ? 'Was due' : 'Arrives'} ${formatDay(line.expected_on)}` : 'Date not set'}
          detailColor={line.late ? colors.orange : colors.grey}
        />
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  top: { padding: space.xl, gap: space.md },
  topRow: { flexDirection: 'row', gap: space.md },
  topText: { flex: 1, minWidth: 0, gap: 4 },
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.round,
    backgroundColor: colors.lightBlue,
  },
  offerChip: { backgroundColor: colors.lightGreen },
  price: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  struck: { textDecorationLine: 'line-through' },
  spec: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  specValue: { flexShrink: 1, textAlign: 'right' },
  flex: { flex: 1, minWidth: 0 },
  uoms: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  uom: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: 16, backgroundColor: colors.mist },
  uomSales: { backgroundColor: colors.lightBlue },
  warehouse: { gap: 6 },
  similar: { gap: 0 },
  similarTitle: { paddingHorizontal: space.xs, paddingBottom: space.sm },
});
