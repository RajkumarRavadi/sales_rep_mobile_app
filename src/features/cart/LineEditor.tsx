import { type ComponentProps, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, RoundButton } from '@/components/Button';
import { Text } from '@/components/Text';
import { TextButton } from '@/components/TextButton';
import { useItemDetail } from '@/features/items/useItems';
import { formatMoney } from '@/lib/format';
import { colors, fonts, radius, size, space } from '@/theme';

import { qtyText } from './CartControls';
import { changeLine } from './cartState';
import type { CartLine } from './useCart';

type Props = { customer: string; line: CartLine | null; onClose: () => void };

const number = (text: string) => {
  const value = Number(text.replace(/,/g, '').trim());
  return Number.isFinite(value) ? value : NaN;
};

/** Sheet for one cart line: unit, quantity, a price of the rep's own, and a note for the office. */
export function LineEditor({ customer, line, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const detail = useItemDetail(line?.item_code ?? '');
  const [uom, setUom] = useState('');
  const [qty, setQty] = useState('');
  const [rate, setRate] = useState('');
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!line) return;
    setUom(line.uom);
    setQty(qtyText(line.qty));
    setRate(line.rep_rate ? String(line.rep_rate) : '');
    setNote(line.note ?? '');
    setProblem(null);
  }, [line]);

  if (!line) return null;
  const units = detail.data?.units ?? [{ uom: line.uom, factor: line.conversion_factor, rate: line.price_list_rate, default: true }];
  const unit = units.find((u) => u.uom === uom) ?? units[0];
  const listPrice = uom === line.uom ? line.price_list_rate : unit.rate;

  const save = () => {
    const q = number(qty);
    if (!(q > 0)) return setProblem('Type a quantity above 0.');
    const typed = rate.trim() ? number(rate) : null;
    if (typed !== null && !(typed > 0)) return setProblem('Type a price above 0, or leave it empty for the list price.');
    const hint = { item_name: line.item_name, image: line.image, unitPrice: unit.rate, stock_uom: line.stock_uom, factor: unit.factor };
    if (uom !== line.uom) {
      // A new unit is a new line: take the old one out and put the new one in.
      changeLine(customer, { item_code: line.item_code, uom: line.uom, qty: 0 });
      changeLine(customer, { item_code: line.item_code, uom, qty: q, rate: typed, note: note.trim() || null }, hint);
    } else {
      changeLine(customer, { item_code: line.item_code, uom, qty: q, rate: typed, note: note.trim() || null }, hint);
    }
    onClose();
  };

  const remove = () => {
    changeLine(customer, { item_code: line.item_code, uom: line.uom, qty: 0 });
    onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: Math.max(space.xl, insets.bottom + space.sm) }]}>
          <View style={styles.top}>
            <Text variant="heading" numberOfLines={2} style={styles.title}>
              {line.item_name}
            </Text>
            <RoundButton icon="close" accessibilityLabel="Close" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            {units.length > 1 ? (
              <>
                <Text variant="label" color={colors.grey}>
                  UNIT
                </Text>
                <View style={styles.units}>
                  {units.map((u) => {
                    const on = u.uom === uom;
                    return (
                      <Pressable
                        key={u.uom}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        onPress={() => setUom(u.uom)}
                        style={[styles.unit, on && styles.unitOn]}
                      >
                        <Text variant="control" color={on ? colors.white : colors.black}>
                          {u.uom}
                          {u.factor !== 1 ? ` of ${qtyText(u.factor)}` : ''}
                        </Text>
                        <Text variant="label" color={on ? colors.paleBlue : colors.grey}>
                          {u.rate != null ? formatMoney(u.rate) : 'No price'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}
            <Field label={`Quantity (${uom})`} value={qty} onChangeText={setQty} keyboardType="decimal-pad" />
            <Field
              label={`Price per ${uom}`}
              value={rate}
              onChangeText={setRate}
              keyboardType="decimal-pad"
              placeholder={listPrice != null ? `${formatMoney(listPrice)} (list price)` : 'List price'}
            />
            <View style={styles.priceHelp}>
              <Text variant="detail" color={colors.grey} style={styles.flex}>
                {rate.trim()
                  ? 'Your price is used instead of the price list and offers.'
                  : 'Empty: the customer’s price list and offers decide.'}
              </Text>
              {rate.trim() ? <TextButton label="Use list price" onPress={() => setRate('')} /> : null}
            </View>
            <Field label="Note for the office" value={note} onChangeText={setNote} multiline maxLength={500} placeholder="e.g. pack separately" />
            {problem ? (
              <Text variant="detailStrong" color={colors.orange}>
                {problem}
              </Text>
            ) : null}
          </ScrollView>
          <View style={styles.buttons}>
            <Button kind="second" icon="close" label="Remove" onPress={remove} />
            <Button label="Save" icon="check" onPress={save} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type FieldProps = ComponentProps<typeof TextInput> & { label: string };

function Field({ label, style, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text variant="label" color={colors.grey}>
        {label}
      </Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.grey} {...input} style={[styles.input, input.multiline && styles.multi, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,10,10,0.35)' },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: space.xl,
    paddingHorizontal: space.xl,
    maxHeight: '90%',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.sm },
  title: { flex: 1 },
  body: { gap: space.md, paddingBottom: space.md },
  units: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  unit: { minHeight: size.touch, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.field, backgroundColor: colors.mist, justifyContent: 'center' },
  unitOn: { backgroundColor: colors.blue },
  field: { borderRadius: radius.field, backgroundColor: colors.mist, paddingHorizontal: space.lg, paddingTop: 10, paddingBottom: 6, gap: 2 },
  input: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black, paddingVertical: 6 },
  multi: { minHeight: 64, textAlignVertical: 'top' },
  priceHelp: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: -4 },
  flex: { flex: 1 },
  buttons: { flexDirection: 'row', gap: 10, paddingTop: space.sm },
});
