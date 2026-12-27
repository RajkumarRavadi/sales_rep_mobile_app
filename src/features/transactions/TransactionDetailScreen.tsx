import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { CircleButton, IconTile, InfoRow, openLink, Section } from '@/components/Blocks';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import type { IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { ResultLayout } from '@/features/results/ResultLayout';
import { fileSource } from '@/lib/api';
import { dialNumber, formatCount, formatDay, formatLongDay, formatMoney, whatsappNumber } from '@/lib/format';
import { colors, space } from '@/theme';

import { StatusTrack } from './StatusTrack';
import { openTransaction, rowIcon, toneColors } from './TransactionRowView';
import { type Kind, type TransactionDetail, useTransaction } from './useTransactions';

const DOC_TYPES = new Set(['Sales Order', 'Quotation', 'Sales Invoice', 'Delivery Note', 'Payment Entry']);

const qty = (n: number) => (Number.isInteger(n) ? formatCount(n) : String(n));

export function TransactionDetailScreen() {
  const { doctype, name } = useLocalSearchParams<{ doctype: string; name: string }>();
  const query = useTransaction(doctype, name);
  const data = query.data;
  const subtitle = data
    ? [data.customer.name, [formatDay(data.date), data.time].filter(Boolean).join(' ')].filter(Boolean).join(', ')
    : undefined;

  return (
    <ResultLayout
      title={data ? `${data.noun} ${data.name}` : name}
      subtitle={subtitle}
      query={query}
      actions={data ? <BottomActions data={data} /> : null}
    >
      {(d) => (
        <>
          <StatusTrack track={d.track} />
          <Summary data={d} />
          {d.items.length > 0 ? <Items data={d} /> : null}
          {d.type !== 'payments' ? <Totals data={d} /> : null}
          {d.references.length > 0 ? <References data={d} /> : null}
          <Facts data={d} />
          {d.payment_schedule.length > 1 || (d.type === 'invoices' && d.payment_schedule.length > 0) ? (
            <Schedule data={d} />
          ) : null}
          <Customer data={d} />
          {d.links.length > 0 ? <Links data={d} /> : null}
          {d.terms ? (
            <Section title="Terms">
              <Text variant="detail" color={colors.grey}>
                {d.terms}
              </Text>
            </Section>
          ) : null}
          <Text variant="label" color={colors.grey} style={styles.meta}>
            Made by {d.created_by} on {formatDay(d.created_on)}
            {d.status ? ` · ERPNext status: ${d.status}` : ''}
          </Text>
        </>
      )}
    </ResultLayout>
  );
}

// ---------------------------------------------------------------- top

/** The big number and what it means: "To be paid 30,250, due 28 Dec, 0 paid". */
function Summary({ data }: { data: TransactionDetail }) {
  const tone = toneColors[data.tone];
  const info = data.info;
  const facts: string[] = [];
  if (data.type === 'invoices') {
    if (info.due_date) facts.push(`Due ${formatDay(String(info.due_date))}`);
    if (typeof info.paid === 'number') facts.push(`${formatMoney(info.paid)} paid`);
    if (typeof info.outstanding === 'number' && info.outstanding > 0) facts.push(`${formatMoney(info.outstanding)} left`);
  } else if (data.type === 'quotes' && info.valid_till) {
    facts.push(`Valid till ${formatDay(String(info.valid_till))}`);
  } else if (data.type === 'orders' && info.delivery_date) {
    facts.push(`Deliver by ${formatDay(String(info.delivery_date))}`);
  } else if (data.type === 'payments' && info.mode_of_payment) {
    facts.push(String(info.mode_of_payment));
  } else if (data.type === 'deliveries') {
    facts.push(`${qty(data.totals.total_qty)} units`);
  }
  return (
    <Card style={styles.summary}>
      <Text variant="detailStrong" color={tone.ink}>
        {data.workflow_state || data.label}
      </Text>
      <Text variant="title">{formatMoney(data.totals.amount, data.currency)}</Text>
      {facts.length > 0 ? (
        <Text variant="detail" color={colors.grey}>
          {facts.join(' · ')}
        </Text>
      ) : null}
    </Card>
  );
}

// ---------------------------------------------------------------- lines and money

function Items({ data }: { data: TransactionDetail }) {
  return (
    <Section title={`${data.items.length} ${data.items.length === 1 ? 'item' : 'items'}`}>
      {data.items.map((line, index) => {
        const sent =
          data.type === 'orders' && line.delivered_qty != null && line.delivered_qty > 0
            ? ` · ${qty(line.delivered_qty)} of ${qty(line.qty)} sent`
            : '';
        return (
          <Pressable
            key={`${line.item_code}-${index}`}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/item/[code]', params: { code: line.item_code, name: line.item_name } })}
            style={({ pressed }) => [styles.line, pressed && styles.pressed]}
          >
            <Avatar name={line.item_name} source={fileSource(line.image)} size={60} />
            <View style={styles.lineText}>
              <Text variant="row" numberOfLines={2}>
                {line.item_name}
              </Text>
              <Text variant="detail" color={colors.grey}>
                {line.is_free_item ? `${qty(line.qty)} ${line.uom} free` : `${qty(line.qty)} ${line.uom} × ${formatMoney(line.rate)}`}
                {line.discount_percentage ? ` (${line.discount_percentage}% off)` : ''}
                {sent}
              </Text>
            </View>
            <Text variant="button">{formatMoney(line.amount)}</Text>
          </Pressable>
        );
      })}
    </Section>
  );
}

function Totals({ data }: { data: TransactionDetail }) {
  const t = data.totals;
  return (
    <Card style={styles.totals}>
      <MoneyLine label="Items" value={t.total} />
      {t.discount ? <MoneyLine label="Discount" value={-t.discount} /> : null}
      {t.taxes.map((tax, index) => (
        <MoneyLine key={`${tax.description}-${index}`} label={tax.description} value={tax.amount} />
      ))}
      {t.rounding ? <MoneyLine label="Rounding" value={t.rounding} /> : null}
      <View accessible style={styles.totalRow}>
        <Text variant="title">Total</Text>
        <Text variant="title">{formatMoney(t.amount)}</Text>
      </View>
      {t.in_words ? (
        <Text variant="label" color={colors.grey}>
          {t.in_words}
        </Text>
      ) : null}
    </Card>
  );
}

function MoneyLine({ label, value }: { label: string; value: number }) {
  return (
    <View accessible style={styles.moneyLine}>
      <Text variant="detail" color={colors.grey} style={styles.moneyLabel}>
        {label}
      </Text>
      <Text variant="detail" color={colors.grey}>
        {value < 0 ? `−${formatMoney(-value)}` : formatMoney(value)}
      </Text>
    </View>
  );
}

function References({ data }: { data: TransactionDetail }) {
  return (
    <Section title="What it paid">
      {data.references.map((ref) => {
        const open = DOC_TYPES.has(ref.doctype);
        const done = ref.outstanding <= ref.allocated;
        const row = (
          <InfoRow
            lead={<IconTile icon={done ? 'check' : 'document'} tone={done ? 'green' : 'orange'} />}
            title={`${ref.doctype === 'Sales Order' ? 'Order' : ref.doctype === 'Sales Invoice' ? 'Invoice' : ref.doctype} ${ref.name}`}
            detail={[
              ref.due_date && `Due ${formatDay(ref.due_date)}`,
              `${formatMoney(ref.allocated)} of ${formatMoney(ref.total)}`,
              !done && `${formatMoney(ref.outstanding - ref.allocated)} still due`,
            ]
              .filter(Boolean)
              .join(', ')}
          />
        );
        return open ? (
          <Pressable key={`${ref.doctype}/${ref.name}`} accessibilityRole="button" onPress={() => openTransaction(ref.doctype, ref.name)}>
            {row}
          </Pressable>
        ) : (
          <View key={`${ref.doctype}/${ref.name}`}>{row}</View>
        );
      })}
    </Section>
  );
}

// ---------------------------------------------------------------- facts

type Fact = { icon: IconName; label: string; value: (v: string | number) => string };

const percent = (v: string | number) => `${Math.round(Number(v))}%`;
const money = (v: string | number) => formatMoney(Number(v));
const text = (v: string | number) => String(v);
const longDay = (v: string | number) => formatLongDay(String(v));

/** How each key of `info` is shown. Keys not listed here are not shown. */
const FACTS: Record<string, Fact> = {
  delivery_date: { icon: 'truck', label: 'Delivery day', value: longDay },
  valid_till: { icon: 'calendar', label: 'Valid till', value: longDay },
  due_date: { icon: 'calendar', label: 'Due', value: longDay },
  per_delivered: { icon: 'truck', label: 'Delivered', value: percent },
  per_billed: { icon: 'document', label: 'Billed', value: percent },
  po_no: { icon: 'document', label: "Customer's order number", value: text },
  order_type: { icon: 'tag', label: 'Order type', value: text },
  warehouse: { icon: 'items', label: 'From warehouse', value: text },
  price_list: { icon: 'tag', label: 'Price list', value: text },
  lost_reason: { icon: 'warning', label: 'Why it was lost', value: text },
  return_against: { icon: 'undo', label: 'Against invoice', value: text },
  write_off: { icon: 'coins', label: 'Written off', value: money },
  transporter: { icon: 'truck', label: 'Transporter', value: text },
  driver: { icon: 'person', label: 'Driver', value: text },
  vehicle_no: { icon: 'truck', label: 'Vehicle', value: text },
  lr_no: { icon: 'document', label: 'LR number', value: text },
  lr_date: { icon: 'calendar', label: 'LR date', value: longDay },
  mode_of_payment: { icon: 'coins', label: 'Paid by', value: text },
  reference_no: { icon: 'document', label: 'Reference', value: text },
  reference_date: { icon: 'calendar', label: 'Reference date', value: longDay },
  received_into: { icon: 'coins', label: 'Received into', value: text },
  allocated: { icon: 'check', label: 'Set against invoices', value: money },
  unallocated: { icon: 'warning', label: 'Not linked to an invoice yet', value: money },
  remarks: { icon: 'chat', label: 'Remarks', value: text },
};

function Facts({ data }: { data: TransactionDetail }) {
  const rows = Object.entries(data.info).filter(([key, value]) => {
    if (!FACTS[key]) return false;
    // Zero percentages and amounts say nothing.
    if (typeof value === 'number' && value === 0) return false;
    return true;
  });
  const { billing, shipping } = data.addresses;
  if (rows.length === 0 && !billing && !shipping) return null;
  return (
    <Section>
      {rows.map(([key, value]) => {
        const fact = FACTS[key];
        const row = (
          <InfoRow
            lead={<IconTile icon={fact.icon} tone={key === 'unallocated' ? 'orange' : 'blue'} />}
            title={fact.value(value)}
            detail={fact.label}
          />
        );
        return key === 'return_against' ? (
          <Pressable key={key} accessibilityRole="button" onPress={() => openTransaction('Sales Invoice', String(value))}>
            {row}
          </Pressable>
        ) : (
          <View key={key}>{row}</View>
        );
      })}
      {shipping ? <InfoRow lead={<IconTile icon="pin" />} title={shipping} detail="Deliver to" /> : null}
      {billing ? <InfoRow lead={<IconTile icon="pin" tone="grey" />} title={billing} detail="Billing address" /> : null}
    </Section>
  );
}

function Schedule({ data }: { data: TransactionDetail }) {
  return (
    <Section title="Payment terms">
      {data.payment_schedule.map((part, index) => (
        <InfoRow
          key={`${part.due_date}-${index}`}
          lead={<IconTile icon={part.outstanding <= 0 ? 'check' : 'clock'} tone={part.outstanding <= 0 ? 'green' : 'blue'} />}
          title={formatMoney(part.amount)}
          detail={[
            part.due_date && `Due ${formatDay(part.due_date)}`,
            part.outstanding > 0 && part.paid > 0 && `${formatMoney(part.outstanding)} left`,
            part.outstanding <= 0 && 'Paid',
          ]
            .filter(Boolean)
            .join(', ')}
        />
      ))}
    </Section>
  );
}

// ---------------------------------------------------------------- people and connections

function Customer({ data }: { data: TransactionDetail }) {
  const c = data.customer;
  if (!c.id) return null;
  const isCustomer = c.type === 'Customer';
  const phone = c.mobile;
  return (
    <Section title={isCustomer ? 'Customer' : c.type}>
      <Pressable
        accessibilityRole={isCustomer ? 'button' : undefined}
        disabled={!isCustomer}
        onPress={() => router.push({ pathname: '/customer/[id]', params: { id: c.id as string, name: c.name ?? '' } })}
      >
        <InfoRow
          lead={<Avatar name={c.name ?? c.id} source={fileSource(c.image)} />}
          title={c.name ?? c.id}
          detail={[c.contact, phone].filter(Boolean).join(', ') || null}
          actions={
            phone ? (
              <>
                <CircleButton
                  icon="phone"
                  label={`Call ${c.name ?? ''}`}
                  onPress={() => openLink(`tel:${dialNumber(phone)}`, 'Calls are not available on this device')}
                />
                <CircleButton
                  icon="chat"
                  label={`WhatsApp ${c.name ?? ''}`}
                  onPress={() => openLink(`https://wa.me/${whatsappNumber(phone)}`, 'WhatsApp could not be opened')}
                />
              </>
            ) : null
          }
        />
      </Pressable>
    </Section>
  );
}

function Links({ data }: { data: TransactionDetail }) {
  return (
    <Section title="Connected">
      {data.links.map((link) => {
        const tone = link.tone === 'red' ? 'orange' : link.tone;
        return (
          <Pressable
            key={`${link.doctype}/${link.name}`}
            accessibilityRole="button"
            onPress={() => openTransaction(link.doctype, link.name)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <InfoRow
              lead={<IconTile icon={rowIcon(link.type as Kind, link.tone)} tone={tone} />}
              title={`${link.noun} ${link.name}`}
              detail={[formatDay(link.date), formatMoney(link.amount)].filter(Boolean).join(', ')}
              actions={
                <Text variant="detailStrong" color={toneColors[link.tone].ink} style={styles.linkState}>
                  {link.label}
                </Text>
              }
            />
          </Pressable>
        );
      })}
    </Section>
  );
}

// ---------------------------------------------------------------- buttons

/** A plain-text summary to share: number, customer, amount, status and the first lines. */
function shareText(data: TransactionDetail) {
  const lines = data.items
    .slice(0, 10)
    .map((line) => `• ${line.item_name}: ${qty(line.qty)} ${line.uom} × ${formatMoney(line.rate)} = ${formatMoney(line.amount)}`);
  if (data.items.length > 10) lines.push(`…and ${data.items.length - 10} more`);
  return [
    `${data.noun} ${data.name}${data.date ? ` (${formatDay(data.date)})` : ''}`,
    data.customer.name,
    `${formatMoney(data.totals.amount)} · ${data.workflow_state || data.label}`,
    ...lines,
  ]
    .filter(Boolean)
    .join('\n');
}

function BottomActions({ data }: { data: TransactionDetail }) {
  const has = (id: string) => data.actions.some((a) => a.id === id);
  const phone = data.customer.mobile;
  const share = () => Share.share({ message: shareText(data) }).catch(() => undefined);
  return (
    <>
      {has('share') ? <Button kind="second" icon="send" label="Share" onPress={share} /> : null}
      {has('whatsapp') && phone ? (
        <Button
            icon="chat"
            label="WhatsApp"
            onPress={() =>
              openLink(
                `https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(shareText(data))}`,
                'WhatsApp could not be opened',
              )
            }
        />
      ) : has('customer') && data.customer.id ? (
        <Button
            icon="person"
            label="Customer"
            onPress={() =>
              router.push({ pathname: '/customer/[id]', params: { id: data.customer.id as string, name: data.customer.name ?? '' } })
            }
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  summary: { padding: space.xl, gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  lineText: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.6 },
  totals: { padding: space.xl, gap: 6 },
  moneyLine: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  moneyLabel: { flex: 1, minWidth: 0 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  linkState: { marginLeft: space.sm },
  meta: { textAlign: 'center', paddingVertical: space.sm },
});
