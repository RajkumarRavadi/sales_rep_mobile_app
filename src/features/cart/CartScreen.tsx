import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BottomBar } from '@/components/BottomBar';
import { Button, RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Message } from '@/components/Message';
import { Notice } from '@/components/Notice';
import { ProblemView } from '@/components/ProblemView';
import { Text } from '@/components/Text';
import { TextButton } from '@/components/TextButton';
import { goBack } from '@/features/results/ResultLayout';
import { fileSource } from '@/lib/api';
import { formatMoney, plural } from '@/lib/format';
import { colors, radius, size, space } from '@/theme';

import { qtyText, Stepper } from './CartControls';
import { changeLine, setActiveCustomer, useActiveCustomer, useCartSaving } from './cartState';
import { LineEditor } from './LineEditor';
import { type Cart, type CartLine, clearCart, useCart } from './useCart';

export function CartScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ customer?: string; name?: string }>();
  const active = useActiveCustomer();
  const customer = params.customer || active?.id || '';
  const query = useCart(customer);
  const saving = useCartSaving();
  const [editing, setEditing] = useState<CartLine | null>(null);
  const [pulling, setPulling] = useState(false);
  const cart = query.data;
  const name = cart?.customer?.name ?? params.name ?? (active?.id === customer ? active.name : customer);

  // Opening a customer's cart means taking their order: item screens add to it.
  useEffect(() => {
    if (customer && active?.id !== customer && name) setActiveCustomer({ id: customer, name });
  }, [customer, active?.id, name]);

  if (query.error && !cart) {
    return (
      <ProblemView
        error={query.error}
        retrying={query.isFetching}
        onRetry={() => query.refetch()}
        lead={<RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />}
      />
    );
  }

  const lines = cart?.lines ?? [];
  const empty = !!cart && lines.length === 0;

  const askClear = () =>
    Alert.alert('Empty the cart?', `Every item for ${name} is taken out.`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Empty',
        style: 'destructive',
        onPress: () => clearCart(customer).catch(() => Alert.alert('Could not empty the cart', 'Try again.')),
      },
    ]);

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
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      >
        <View style={styles.titleRow}>
          <View style={styles.title}>
            <Text variant="title" accessibilityRole="header">
              Cart
            </Text>
            <Text variant="detail" color={colors.grey} numberOfLines={1}>
              {name}
              {cart?.price_list ? ` · ${cart.price_list}` : ''}
            </Text>
          </View>
          {lines.length > 0 ? <TextButton label="Empty" color={colors.orange} onPress={askClear} /> : null}
        </View>

        {!cart ? (
          <Card style={styles.loading}>
            <Text variant="detail" color={colors.grey}>
              Loading the cart…
            </Text>
          </Card>
        ) : empty ? (
          <View style={styles.empty}>
            <Message icon="cart" tone="calm" title="Your cart is empty" detail="Add items from the item lists." />
            <Button kind="second" icon="plus" label="Add items" onPress={() => router.navigate('/items')} />
          </View>
        ) : (
          <>
            {cart.warnings.map((w, i) => (
              <Notice key={`${w.kind}-${w.item_code}-${i}`} text={w.text} />
            ))}
            <Card style={styles.lines}>
              {lines.map((line, index) => (
                <LineRow key={line.line} line={line} first={index === 0} customer={customer} onEdit={() => setEditing(line)} />
              ))}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.navigate('/items')}
                style={({ pressed }) => [styles.addMore, pressed && styles.pressed]}
              >
                <Text variant="control" color={colors.blue}>
                  + Add more items
                </Text>
              </Pressable>
            </Card>
            <Totals cart={cart} saving={saving} />
          </>
        )}
      </ScrollView>
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
        {lines.length > 0 ? (
          <Button
            label={saving ? 'Saving…' : `Preview order · ${formatMoney(cart?.totals.amount ?? 0)}`}
            disabled={saving}
            onPress={() => router.push({ pathname: '/checkout', params: { customer } })}
          />
        ) : null}
      </BottomBar>
      <LineEditor customer={customer} line={editing} onClose={() => setEditing(null)} />
    </View>
  );
}

function LineRow({ line, first, customer, onEdit }: { line: CartLine; first: boolean; customer: string; onEdit: () => void }) {
  const changed = line.rate !== line.price_list_rate && line.price_list_rate > 0;
  return (
    <View style={[styles.line, !first && styles.lineBorder]}>
      <View style={styles.lineTop}>
        <Avatar name={line.item_name} source={fileSource(line.image)} size={48} />
        <Pressable accessibilityRole="button" accessibilityHint="Change unit, price or note" onPress={onEdit} disabled={line.is_free_item} style={styles.lineText}>
          <Text variant="row" numberOfLines={2}>
            {line.item_name}
          </Text>
          <Text variant="detail" color={colors.grey}>
            {qtyText(line.qty)} {line.uom} × {formatMoney(line.rate)}
            {changed ? (
              <Text variant="detail" color={colors.grey} style={styles.struck}>
                {` ${formatMoney(line.price_list_rate)}`}
              </Text>
            ) : null}
          </Text>
          <View style={styles.tags}>
            {line.is_free_item ? <Tag text="Free" ink={colors.green} fill={colors.lightGreen} /> : null}
            {line.rep_rate ? <Tag text="Your price" ink={colors.blue} fill={colors.lightBlue} /> : null}
            {line.offer && !line.rep_rate ? <Tag text={line.offer} ink={colors.green} fill={colors.lightGreen} /> : null}
            {line.short_by > 0 ? <Tag text={`${qtyText(line.stock)} ${line.stock_uom} in stock`} ink={colors.orange} fill={colors.lightOrange} /> : null}
          </View>
          {line.note ? (
            <Text variant="detail" color={colors.grey} numberOfLines={2}>
              Note: {line.note}
            </Text>
          ) : null}
        </Pressable>
        <Text variant="button">{formatMoney(line.amount)}</Text>
      </View>
      {!line.is_free_item ? (
        <View style={styles.lineActions}>
          <Stepper
            compact
            qty={line.qty}
            label={`${line.item_name}, ${line.uom}`}
            onChange={(qty) => changeLine(customer, { item_code: line.item_code, uom: line.uom, qty })}
          />
          <TextButton label="Unit, price, note" onPress={onEdit} />
        </View>
      ) : null}
    </View>
  );
}

function Tag({ text, ink, fill }: { text: string; ink: string; fill: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: fill }]}>
      <Text variant="label" color={ink} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

export function Totals({ cart, saving }: { cart: Cart; saving: boolean }) {
  const t = cart.totals;
  const line = (label: string, value: number, negative = false) => (
    <View key={label} accessible style={styles.money}>
      <Text variant="detail" color={colors.grey} style={styles.flex}>
        {label}
      </Text>
      <Text variant="detail" color={colors.grey}>
        {negative ? `−${formatMoney(value)}` : formatMoney(value)}
      </Text>
    </View>
  );
  return (
    <Card style={styles.totals}>
      {line(plural(cart.count, 'item'), t.total)}
      {t.discount ? line('Discount', t.discount, true) : null}
      {t.taxes.map((tax) => line(tax.description, tax.amount))}
      {t.rounding ? line('Rounding', t.rounding) : null}
      <View accessible style={styles.totalRow}>
        <Text variant="title">Total</Text>
        <Text variant="title">{formatMoney(t.amount)}</Text>
      </View>
      {saving ? (
        <Text variant="label" color={colors.grey}>
          Updating prices…
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  content: { flexGrow: 1, width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xs, marginBottom: space.xs },
  title: { flex: 1, minWidth: 0, gap: 4 },
  loading: { padding: space.xl },
  empty: { gap: space.lg, alignItems: 'center', paddingTop: space.xxl },
  lines: { paddingHorizontal: space.xl, paddingVertical: 4 },
  line: { paddingVertical: space.lg, gap: space.sm },
  lineBorder: { borderTopWidth: 1, borderTopColor: colors.rowLine },
  lineTop: { flexDirection: 'row', gap: space.md },
  lineText: { flex: 1, minWidth: 0, gap: 3 },
  struck: { textDecorationLine: 'line-through' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.round, maxWidth: '100%' },
  lineActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 60 },
  addMore: { minHeight: size.touch, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.rowLine },
  pressed: { opacity: 0.6 },
  totals: { padding: space.xl, gap: 6 },
  money: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1, minWidth: 0 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
});
