import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconTile, InfoRow, Section } from '@/components/Blocks';
import { BottomBar } from '@/components/BottomBar';
import { Button, RoundButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Notice } from '@/components/Notice';
import { ProblemView } from '@/components/ProblemView';
import { Text } from '@/components/Text';
import { goBack } from '@/features/results/ResultLayout';
import type { ApiError } from '@/lib/api';
import { formatDay, formatMoney } from '@/lib/format';
import { colors, fonts, radius, size, space } from '@/theme';

import { Totals } from './CartScreen';
import { qtyText } from './CartControls';
import { setActiveCustomer, useCartSaving } from './cartState';
import { placeOrder, useCart } from './useCart';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** YYYY-MM-DD in the phone's own time zone. */
const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Today and the next five days, for "Deliver on". */
function deliveryDays() {
  const today = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const iso = isoDay(d);
    return { iso, label: i < 2 ? formatDay(iso) : `${WEEKDAYS[d.getDay()]} ${d.getDate()}` };
  });
}

/** Order preview from the design: who, what, how much, when; then Quote or Place order. */
export function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const { customer = '' } = useLocalSearchParams<{ customer: string }>();
  const query = useCart(customer);
  const saving = useCartSaving();
  const days = useMemo(deliveryDays, []);
  const [day, setDay] = useState(days[1].iso);
  const [note, setNote] = useState('');
  const [placing, setPlacing] = useState<'order' | 'quote' | null>(null);
  const cart = query.data;

  // The preview shows the server's latest cart: prices, credit and stock as they are now.
  useEffect(() => {
    query.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (cart?.note && !note) setNote(cart.note);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart?.note]);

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

  const place = async (as: 'order' | 'quote') => {
    setPlacing(as);
    try {
      const placed = await placeOrder({ customer, place_as: as, delivery_date: day, note: note.trim() });
      setActiveCustomer(null);
      router.replace({
        pathname: '/order-placed',
        params: { doctype: placed.doctype, name: placed.name, amount: String(placed.amount), customer: cart?.customer?.name ?? customer },
      });
    } catch (error) {
      Alert.alert(as === 'order' ? 'Order not placed' : 'Quote not saved', (error as ApiError).serverMessage ?? 'Check your connection and try again.');
    } finally {
      setPlacing(null);
    }
  };

  const who = cart?.customer;
  const lines = cart?.lines ?? [];
  const busy = !!placing || saving || query.isFetching;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(size.screenTop, insets.top + space.sm) }]}
      >
        <View style={styles.title}>
          <Text variant="title" accessibilityRole="header">
            Order preview
          </Text>
          <Text variant="detail" color={colors.grey}>
            This is what the customer will get
          </Text>
        </View>
        {!cart ? (
          <Card style={styles.pad}>
            <Text variant="detail" color={colors.grey}>
              Loading…
            </Text>
          </Card>
        ) : (
          <>
            {cart.warnings.map((w, i) => (
              <Notice key={`${w.kind}-${i}`} text={w.text} />
            ))}
            <Section>
              <InfoRow lead={<IconTile icon="customers" />} title={who?.name ?? customer} detail={who?.address ?? 'No address on file'} />
              {who?.credit_limit ? (
                <InfoRow
                  lead={<IconTile icon="coins" tone={who.over_credit_by > 0 ? 'orange' : 'green'} />}
                  title={who.over_credit_by > 0 ? `${formatMoney(who.over_credit_by)} over credit limit` : `${formatMoney(who.credit_left ?? 0)} credit left`}
                  detail={`Limit ${formatMoney(who.credit_limit)} · ${formatMoney(who.outstanding)} outstanding`}
                />
              ) : null}
            </Section>
            <Section title={`${cart.count} ${cart.count === 1 ? 'item' : 'items'}`}>
              {lines.map((line) => (
                <View key={line.line} accessible style={styles.line}>
                  <View style={styles.flex}>
                    <Text variant="detailStrong" numberOfLines={2}>
                      {line.item_name}
                    </Text>
                    <Text variant="detail" color={colors.grey}>
                      {line.is_free_item ? `${qtyText(line.qty)} ${line.uom} free` : `${qtyText(line.qty)} ${line.uom} × ${formatMoney(line.rate)}`}
                      {line.note ? ` · ${line.note}` : ''}
                    </Text>
                  </View>
                  <Text variant="detailStrong">{formatMoney(line.amount)}</Text>
                </View>
              ))}
            </Section>
            <Totals cart={cart} saving={saving} />
            <Section title="Deliver on">
              <View style={styles.days}>
                {days.map((d) => {
                  const on = d.iso === day;
                  return (
                    <Pressable
                      key={d.iso}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => setDay(d.iso)}
                      style={[styles.day, on && styles.dayOn]}
                    >
                      <Text variant="control" color={on ? colors.white : colors.black}>
                        {d.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Section>
            <Card style={styles.noteCard}>
              <Text variant="label" color={colors.grey}>
                Note for the warehouse
              </Text>
              <TextInput
                accessibilityLabel="Note for the warehouse"
                value={note}
                onChangeText={setNote}
                multiline
                maxLength={500}
                placeholder="e.g. Deliver before noon"
                placeholderTextColor={colors.grey}
                style={styles.note}
              />
            </Card>
            <Text variant="label" color={colors.grey} style={styles.help}>
              Place order sends a draft Sales Order for review. Quote saves it as a quotation.
            </Text>
          </>
        )}
      </ScrollView>
      <BottomBar>
        <RoundButton icon="back" accessibilityLabel="Back" onPress={goBack} />
        {cart && lines.length > 0 ? (
          <>
            <Button kind="second" label={placing === 'quote' ? 'Saving…' : 'Quote'} disabled={busy} onPress={() => place('quote')} />
            <Button
              icon="check"
              label={placing === 'order' ? 'Placing…' : `Place · ${formatMoney(cart.totals.amount)}`}
              disabled={busy}
              onPress={() => place('order')}
            />
          </>
        ) : null}
      </BottomBar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.mist },
  content: { flexGrow: 1, width: '100%', maxWidth: size.maxContent, alignSelf: 'center', paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.md },
  title: { gap: 4, paddingHorizontal: space.xs, marginBottom: space.xs },
  pad: { padding: space.xl },
  line: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  flex: { flex: 1, minWidth: 0 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  day: { height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.mist, justifyContent: 'center' },
  dayOn: { backgroundColor: colors.blue },
  noteCard: { padding: space.xl, gap: 4 },
  note: { fontFamily: fonts.medium, fontSize: 16, color: colors.black, minHeight: 64, textAlignVertical: 'top', borderRadius: radius.field },
  help: { textAlign: 'center', paddingHorizontal: space.xl },
});
