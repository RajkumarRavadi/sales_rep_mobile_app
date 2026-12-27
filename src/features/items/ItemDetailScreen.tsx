import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconTile } from '@/components/Blocks';
import { BottomBar } from '@/components/BottomBar';
import { RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Bone } from '@/components/Loading';
import { ProblemView } from '@/components/ProblemView';
import { Text } from '@/components/Text';
import { CartBar, defaultUnit, qtyText, Stepper } from '@/features/cart/CartControls';
import { changeLine, qtyInCart, useActiveCustomer } from '@/features/cart/cartState';
import { useCart } from '@/features/cart/useCart';
import { goBack } from '@/features/results/ResultLayout';
import { fileSource } from '@/lib/api';
import { formatCount, formatDay, formatMoney } from '@/lib/format';
import { colors, radius, size, space } from '@/theme';

import { type ItemDetail, type ItemRow, type Unit, useItemDetail } from './useItems';

const LOW = 20;
const qty = (n: number) => formatCount(Math.round(n));

type Tag = { text: string; ink: string; fill: string };

/** The tag on the picture: arriving, running low, an offer, or how many are in stock (as in the design). */
function tagFor(stock: number, isStock: boolean, arriving: string | null, offer: string | null, uom: string): Tag | null {
  if (isStock && stock <= 0 && arriving) return { text: `Arrives ${formatDay(arriving)}`, ink: colors.blue, fill: colors.lightBlue };
  if (isStock && stock <= 0) return { text: 'Out of stock', ink: colors.orange, fill: colors.lightOrange };
  if (isStock && stock < LOW) return { text: `Only ${qty(stock)} left`, ink: colors.orange, fill: colors.lightOrange };
  if (offer) return { text: offer, ink: colors.green, fill: colors.lightGreen };
  if (isStock) return { text: `${qty(stock)} ${uom} in stock`, ink: colors.black, fill: colors.mist };
  return null;
}

/** "Box of 10", or "per Nos" for the stock unit. */
const packText = (unit: Unit) => (unit.factor !== 1 ? `${unit.uom} of ${qtyText(unit.factor)}` : `per ${unit.uom}`);

export function ItemDetailScreen() {
  const insets = useSafeAreaInsets();
  const { code, name } = useLocalSearchParams<{ code: string; name?: string }>();
  const query = useItemDetail(code);
  const customer = useActiveCustomer();
  const cart = useCart(customer?.id);
  const [uom, setUom] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);
  const data = query.data;

  // Start on the item's default unit (its Sales UOM) once the item has loaded.
  useEffect(() => {
    if (data && !uom) setUom(defaultUnit(data.units, data.item.stock_uom).uom);
  }, [data, uom]);

  if (query.error && !data) {
    return (
      <ProblemView
        error={query.error}
        retrying={query.isFetching}
        onRetry={() => query.refetch()}
        lead={<RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />}
      />
    );
  }

  const units = data?.units?.length ? data.units : data ? [defaultUnit(undefined, data.item.stock_uom)] : [];
  const unit = units.find((u) => u.uom === uom) ?? units[0];
  const inCart = data && unit ? qtyInCart(cart.data, data.item.item_code, unit.uom) : 0;
  const setQty = (next: number) => {
    if (!customer || !data || !unit) return;
    changeLine(
      customer.id,
      { item_code: data.item.item_code, uom: unit.uom, qty: next },
      { item_name: data.item.item_name, image: data.item.image, unitPrice: unit.rate, stock_uom: data.item.stock_uom, factor: unit.factor },
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={async () => {
              setPulling(true);
              await query.refetch();
              setPulling(false);
            }}
            tintColor={colors.blue}
            colors={[colors.blue]}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop - 4, insets.top + space.sm) }]}
      >
        {!data || !unit ? (
          <Loading name={name ?? code} />
        ) : (
          <>
            <Picture data={data} />
            <Heading data={data} unit={unit} />
            {customer ? <LastBought data={data} /> : null}
            {customer && units.length > 1 ? <UnitPicker units={units} value={unit.uom} onChange={setUom} /> : null}
            {customer && inCart > 0 ? <InCartLine data={data} unit={unit} /> : null}
            <Stock data={data} />
            <Offers data={data} />
            <Details data={data} />
            <Similar rows={data.similar} />
          </>
        )}
      </ScrollView>
      <CartBar />
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
        {customer && data && unit ? (
          <Stepper wide qty={inCart} onChange={setQty} label={`${data.item.item_name}, ${unit.uom}`} />
        ) : null}
      </BottomBar>
    </View>
  );
}

// ---------------------------------------------------------------- top

function Picture({ data }: { data: ItemDetail }) {
  const { item, stock, incoming, price } = data;
  const source = fileSource(item.image);
  const [failed, setFailed] = useState(false);
  const tag = tagFor(stock.total, item.is_stock_item, incoming[0]?.expected_on ?? null, price?.offer?.label ?? null, item.stock_uom);
  return (
    <View style={styles.picture}>
      {source && !failed ? (
        <Image source={source} contentFit="contain" onError={() => setFailed(true)} accessibilityLabel={item.item_name} style={styles.image} />
      ) : (
        <View style={styles.noImage}>
          <Icon name="items" size={64} color={colors.paleBlue} />
        </View>
      )}
      {tag ? (
        <View style={[styles.tag, { backgroundColor: tag.fill }]}>
          <Text variant="detailStrong" color={tag.ink} numberOfLines={1}>
            {tag.text}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Heading({ data, unit }: { data: ItemDetail; unit: Unit }) {
  const { item, price } = data;
  // The price of the unit in view; an offer lowers the stock-unit price, so show it on that unit.
  const offerPrice = price?.offer_price != null && unit.uom === price.uom ? price.offer_price : null;
  const rate = offerPrice ?? unit.rate ?? price?.rate ?? null;
  const was = offerPrice != null ? unit.rate ?? price?.rate : null;
  return (
    <View style={styles.heading}>
      <Text variant="heading" accessibilityRole="header">
        {item.item_name}
      </Text>
      <Text variant="detail" color={colors.grey}>
        Code {item.item_code}
        {item.item_group ? ` · ${item.item_group}` : ''}
      </Text>
      <View style={styles.priceRow}>
        <Text variant="title">{rate != null ? formatMoney(rate) : 'No price'}</Text>
        <Text variant="detail" color={colors.grey} style={styles.flex}>
          {packText(unit)}
          {was != null ? `, was ${formatMoney(was)}` : ''}
        </Text>
      </View>
    </View>
  );
}

function LastBought({ data }: { data: ItemDetail }) {
  const last = data.customer?.last_bought;
  return (
    <Card style={styles.lastCard}>
      <IconTile icon="clock" />
      <View style={styles.flex}>
        <Text variant="row">{last ? `Bought ${qtyText(last.qty)} ${last.uom} last time` : 'Not bought yet'}</Text>
        <Text variant="detail" color={colors.grey}>
          {last ? `On ${formatDay(last.date)}, at ${formatMoney(last.rate)}` : 'A good one to suggest'}
        </Text>
      </View>
    </Card>
  );
}

function UnitPicker({ units, value, onChange }: { units: Unit[]; value: string; onChange: (uom: string) => void }) {
  return (
    <Card style={styles.unitCard}>
      <Text variant="row">Sell in</Text>
      <View accessibilityRole="radiogroup" style={styles.units}>
        {units.map((u) => {
          const on = u.uom === value;
          return (
            <Pressable
              key={u.uom}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(u.uom)}
              style={[styles.unit, on && styles.unitOn]}
            >
              <Text variant="control" color={on ? colors.white : colors.black}>
                {u.factor !== 1 ? `${u.uom} of ${qtyText(u.factor)}` : u.uom}
              </Text>
              <Text variant="label" color={on ? colors.paleBlue : colors.grey}>
                {u.rate != null ? formatMoney(u.rate) : 'No price'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

function InCartLine({ data, unit }: { data: ItemDetail; unit: Unit }) {
  const customer = useActiveCustomer();
  const cart = useCart(customer?.id);
  const line = cart.data?.lines.find((l) => !l.is_free_item && l.item_code === data.item.item_code && l.uom === unit.uom);
  if (!line) return null;
  const changed = line.price_list_rate > 0 && line.rate !== line.price_list_rate;
  return (
    <Text variant="detailStrong" style={styles.inCart}>
      In the cart: {qtyText(line.qty)} {line.uom} × {formatMoney(line.rate)} = {formatMoney(line.amount)}
      {changed ? ` (list ${formatMoney(line.price_list_rate)})` : ''}
      {line.offer ? ` · ${line.offer}` : ''}
    </Text>
  );
}

// ---------------------------------------------------------------- cards

function Stock({ data }: { data: ItemDetail }) {
  const { stock, incoming, item } = data;
  if (!item.is_stock_item) return null;
  const low = stock.total < LOW;
  const total = Math.max(stock.total, 1);
  const head =
    stock.total > 0
      ? `${qty(stock.total)} ${item.stock_uom} in stock`
      : incoming[0]?.expected_on
        ? `Arrives ${formatDay(incoming[0].expected_on)}`
        : 'Out of stock';
  return (
    <Card style={styles.card}>
      <View style={styles.cardHead}>
        <Text variant="row" accessibilityRole="header">
          Stock
        </Text>
        <Text variant="detailStrong" color={low ? colors.orange : colors.grey}>
          {head}
        </Text>
      </View>
      {stock.by_warehouse.map((w) => (
        <View key={w.warehouse} accessible accessibilityLabel={`${w.warehouse_name}: ${qty(w.actual)}`} style={styles.store}>
          <View style={styles.storeHead}>
            <Text variant="detail" color={colors.grey} style={styles.flex} numberOfLines={1}>
              {w.warehouse_name}
            </Text>
            <Text variant="detailStrong">{qty(w.actual)}</Text>
          </View>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${Math.max(3, (w.actual / total) * 100)}%` }]} />
          </View>
          {w.reserved > 0 ? (
            <Text variant="label" color={colors.grey}>
              {qty(w.reserved)} kept for orders
            </Text>
          ) : null}
        </View>
      ))}
      {incoming.map((line, index) => (
        <View key={`${line.purchase_order}-${index}`} style={styles.storeHead}>
          <Text variant="detail" color={line.late ? colors.orange : colors.grey} style={styles.flex}>
            {line.late ? 'Late: ' : 'Coming: '}
            {line.expected_on ? formatDay(line.expected_on) : 'date not set'}
          </Text>
          <Text variant="detailStrong">+{qty(line.qty)}</Text>
        </View>
      ))}
    </Card>
  );
}

function Offers({ data }: { data: ItemDetail }) {
  if (data.offers.length === 0) return null;
  return (
    <Card style={styles.card}>
      <Text variant="row" accessibilityRole="header">
        Offers
      </Text>
      {data.offers.map((offer, index) => (
        <View key={`${offer.label}-${index}`} style={styles.offer}>
          <View style={[styles.tagSmall, { backgroundColor: colors.lightGreen }]}>
            <Text variant="label" color={colors.green}>
              {offer.label}
            </Text>
          </View>
          <Text variant="detail" color={colors.grey} style={styles.flex} numberOfLines={2}>
            {[offer.title, offer.until && `until ${formatDay(offer.until)}`].filter(Boolean).join(', ')}
          </Text>
        </View>
      ))}
    </Card>
  );
}

function Details({ data }: { data: ItemDetail }) {
  const { item, sales, price } = data;
  const rows: [string, string][] = [
    ...(item.item_group ? [['Category', item.item_group] as [string, string]] : []),
    ...(item.brand ? [['Brand', item.brand] as [string, string]] : []),
    ...data.specs.map((s) => [s.label, s.value] as [string, string]),
    ...(item.barcodes.length ? [['Barcode', item.barcodes.join(', ')] as [string, string]] : []),
    ...(price?.price_list ? [['Price list', price.price_list] as [string, string]] : []),
    ['Sold this month', qty(sales.sold_this_month)],
    ['Sold by you', qty(sales.my_sold_this_month)],
  ];
  return (
    <Card style={styles.details}>
      <Text variant="row" accessibilityRole="header">
        Details
      </Text>
      {rows.map(([key, value]) => (
        <View key={key} accessible style={styles.spec}>
          <Text variant="detail" color={colors.grey}>
            {key}
          </Text>
          <Text variant="detailStrong" style={styles.specValue} numberOfLines={2}>
            {value}
          </Text>
        </View>
      ))}
      {item.description ? (
        <Text variant="detail" color={colors.grey} style={styles.description}>
          {item.description}
        </Text>
      ) : null}
    </Card>
  );
}

// ---------------------------------------------------------------- similar items, two per row

function Similar({ rows }: { rows: ItemRow[] }) {
  if (rows.length === 0) return null;
  return (
    <>
      <Text variant="row" accessibilityRole="header" style={styles.similarTitle}>
        Similar items
      </Text>
      <View style={styles.grid}>
        {rows.map((row) => (
          <SimilarCard key={row.item_code} row={row} />
        ))}
      </View>
    </>
  );
}

function SimilarCard({ row }: { row: ItemRow }) {
  const customer = useActiveCustomer();
  const cart = useCart(customer?.id);
  const unit = defaultUnit(row.units, row.uom);
  const source = fileSource(row.image);
  const [failed, setFailed] = useState(false);
  const tag = tagFor(row.stock, true, null, row.offer?.label ?? null, row.uom);
  const inCart = qtyInCart(cart.data, row.item_code, unit.uom);
  const low = row.stock < LOW;
  return (
    <View style={styles.cell}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${row.item_name}, ${row.price != null ? formatMoney(row.price) : 'no price'}`}
        onPress={() => router.push({ pathname: '/item/[code]', params: { code: row.item_code, name: row.item_name } })}
        style={({ pressed }) => [styles.cellTap, pressed && styles.pressed]}
      >
        <View style={styles.thumb}>
          {source && !failed ? (
            <Image source={source} contentFit="contain" onError={() => setFailed(true)} style={styles.thumbImage} accessible={false} />
          ) : (
            <Icon name="items" size={40} color={colors.paleBlue} />
          )}
          {tag ? (
            <View style={[styles.tagSmall, styles.thumbTag, { backgroundColor: tag.fill === colors.mist ? colors.white : tag.fill }]}>
              <Text variant="label" color={tag.ink} numberOfLines={1}>
                {tag.text}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.cellText}>
          <Text variant="detailStrong" numberOfLines={1}>
            {row.item_name}
          </Text>
          <View style={styles.cellPrice}>
            <Text variant="button">{unit.rate != null ? formatMoney(unit.rate) : row.price != null ? formatMoney(row.price) : '—'}</Text>
            <Text variant="label" color={colors.grey} numberOfLines={1} style={styles.flex}>
              {unit.factor !== 1 ? `${unit.uom} of ${qtyText(unit.factor)}` : unit.uom}
            </Text>
          </View>
        </View>
      </Pressable>
      {customer ? (
        <Stepper
          wide
          qty={inCart}
          label={`${row.item_name}, ${unit.uom}`}
          onChange={(next) =>
            changeLine(
              customer.id,
              { item_code: row.item_code, uom: unit.uom, qty: next },
              { item_name: row.item_name, image: row.image, unitPrice: unit.rate, stock_uom: row.uom, factor: unit.factor },
            )
          }
        />
      ) : (
        <View style={styles.meter}>
          <View style={styles.barTrack}>
            <View
              style={[styles.barFill, { width: `${Math.max(6, Math.min(100, (row.stock / 200) * 100))}%` }, low && { backgroundColor: colors.orange }]}
            />
          </View>
          <Text variant="detailStrong" color={low ? colors.orange : colors.grey}>
            {qty(row.stock)} in stock
          </Text>
        </View>
      )}
    </View>
  );
}

function Loading({ name }: { name: string }) {
  return (
    <View accessible accessibilityLabel={`Loading ${name}`} accessibilityState={{ busy: true }} style={styles.loading}>
      <View style={styles.picture} />
      <Bone width="70%" height={22} />
      <Bone width="40%" height={14} />
      <Bone width="50%" height={30} />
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
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.7 },
  picture: {
    height: 236,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '80%', height: 190 },
  noImage: { width: 140, height: 140, borderRadius: 70, backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center' },
  tag: {
    position: 'absolute',
    left: 14,
    top: 14,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    justifyContent: 'center',
    maxWidth: '80%',
  },
  heading: { paddingHorizontal: space.xs, gap: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginTop: 6 },
  lastCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingLeft: space.md, paddingRight: space.xl },
  unitCard: { padding: space.xl, gap: space.md },
  units: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  unit: {
    minHeight: size.touch,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.field,
    backgroundColor: colors.mist,
    justifyContent: 'center',
  },
  unitOn: { backgroundColor: colors.blue },
  inCart: { paddingHorizontal: space.xs },
  card: { padding: space.xl, gap: space.md },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  store: { gap: 6 },
  storeHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.bone, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: colors.blue },
  offer: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tagSmall: { paddingHorizontal: 9, height: 26, borderRadius: 13, justifyContent: 'center' },
  details: { padding: space.xl, gap: 9 },
  spec: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: space.md },
  specValue: { flexShrink: 1, textAlign: 'right' },
  description: { marginTop: space.xs },
  similarTitle: { paddingHorizontal: space.xs, paddingTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '48.5%', flexGrow: 1, backgroundColor: colors.white, borderRadius: radius.card, padding: 10, gap: 8 },
  cellTap: { gap: 8 },
  thumb: { height: 104, borderRadius: 16, backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbImage: { width: '80%', height: 84, marginTop: 12 },
  thumbTag: { position: 'absolute', left: 6, top: 6, maxWidth: '90%' },
  cellText: { paddingHorizontal: space.xs, gap: 4 },
  cellPrice: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  meter: { paddingHorizontal: space.xs, paddingBottom: 6, gap: 6 },
  loading: { gap: space.md },
});
