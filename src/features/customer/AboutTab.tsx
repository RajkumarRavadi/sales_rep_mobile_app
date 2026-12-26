import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { dialNumber, formatDay, formatMoney, whatsappNumber } from '@/lib/format';
import { colors, fonts, radius, space } from '@/theme';

import { CircleButton, IconTile, InfoRow, openLink, Section, StatTile, TileGrid } from '@/components/Blocks';
import type { Overview } from './useCustomerDetail';

type About = Overview['about'];

const call = (number: string) => openLink(`tel:${dialNumber(number)}`, 'This device cannot make calls');

export function AboutTab({ about }: { about: About }) {
  const { contact, address, payment_terms: terms } = about;
  const phone = contact?.mobile_no ?? contact?.phone ?? null;
  const hasDetails = contact || address?.one_line || about.best_time_to_visit || about.tax_id;

  return (
    <View style={styles.tab}>
      <Credit about={about} />

      {hasDetails ? (
        <Section>
          {contact?.name ? (
            <InfoRow
              lead={<IconTile icon="person" />}
              title={contact.name}
              detail={contact.designation}
              actions={
                phone ? (
                  <>
                    <CircleButton icon="phone" label={`Call ${contact.name}`} onPress={() => call(phone)} />
                    <CircleButton
                      icon="chat"
                      tone="green"
                      label={`WhatsApp ${contact.name}`}
                      onPress={() => openLink(`https://wa.me/${whatsappNumber(phone)}`, 'WhatsApp could not be opened')}
                    />
                  </>
                ) : null
              }
            />
          ) : null}
          {address?.one_line ? (
            <InfoRow
              lead={<IconTile icon="pin" />}
              title={address.address_line1 ?? address.one_line}
              detail={[address.city, address.pincode].filter(Boolean).join(' ') || null}
              actions={
                <CircleButton
                  icon="directions"
                  tone="blue"
                  label="Directions"
                  onPress={() =>
                    openLink(
                      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.one_line ?? '')}`,
                      'Maps could not be opened',
                    )
                  }
                />
              }
            />
          ) : null}
          {about.best_time_to_visit ? (
            <InfoRow lead={<IconTile icon="clock" />} title={about.best_time_to_visit} detail="Best time to visit" />
          ) : null}
          {about.tax_id ? <InfoRow lead={<IconTile icon="document" />} title={about.tax_id} detail="GSTIN" /> : null}
        </Section>
      ) : null}

      {about.price_list || terms?.credit_days != null ? (
        <TileGrid>
          {about.price_list ? <StatTile icon="tag" value={about.price_list} label="price list" /> : null}
          {terms?.credit_days != null ? (
            <StatTile
              icon="calendar"
              value={terms.credit_days === 0 ? 'On delivery' : `${terms.credit_days} days`}
              label="to pay"
            />
          ) : null}
        </TileGrid>
      ) : null}

      {about.sales_team.length > 0 ? (
        <Section title="Sales team">
          {about.sales_team.map((person) => {
            const number = person.mobile_no;
            return (
              <InfoRow
                key={`${person.role}-${person.sales_person}`}
                lead={<Initials name={person.sales_person} />}
                title={person.sales_person}
                detail={person.is_you ? `${person.role}, you` : person.role}
                actions={
                  number && !person.is_you ? (
                    <CircleButton icon="phone" label={`Call ${person.sales_person}`} onPress={() => call(number)} />
                  ) : null
                }
              />
            );
          })}
        </Section>
      ) : null}
    </View>
  );
}

/** Credit used against the limit, with overdue in orange; or just what is outstanding when there is no limit. */
function Credit({ about }: { about: About }) {
  const { credit, overdue, next_due: next } = about;
  const limit = credit.limit;
  const overdueShare = limit ? Math.min(overdue.amount / limit, 1) : 0;
  const restShare = limit ? Math.max(Math.min(credit.used / limit, 1) - overdueShare, 0) : 0;
  const nothing = credit.used <= 0 && overdue.amount <= 0 && !next;

  return (
    <Card style={styles.credit}>
      <View style={styles.creditTop}>
        <Text variant="heading">{formatMoney(credit.used)}</Text>
        <Text variant="detail" color={colors.grey}>
          {limit ? `of ${formatMoney(limit)} credit` : 'outstanding'}
        </Text>
      </View>
      {limit ? (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`${credit.used_percent ?? 0} percent of the credit limit used`}
          style={styles.bar}
        >
          {overdueShare > 0 && <View style={[styles.barPart, { flex: overdueShare, backgroundColor: colors.overdueBar }]} />}
          {restShare > 0 && <View style={[styles.barPart, { flex: restShare, backgroundColor: colors.blue }]} />}
          <View style={{ flex: Math.max(1 - overdueShare - restShare, 0) }} />
        </View>
      ) : null}
      {nothing ? (
        <Text variant="detailStrong" color={colors.green}>
          Nothing due
        </Text>
      ) : (
        <View style={styles.creditBottom}>
          {overdue.amount > 0 ? (
            <View style={styles.flag}>
              <Icon name="warning" size={16} color={colors.orange} />
              <Text variant="detailStrong" color={colors.orange}>
                {formatMoney(overdue.amount)} overdue
              </Text>
            </View>
          ) : (
            <View />
          )}
          {next ? (
            <View style={styles.flag}>
              <Icon name="clock" size={16} color={colors.grey} />
              <Text variant="detailStrong" color={colors.grey}>
                {formatMoney(next.amount)} by {formatDay(next.due_date)}
              </Text>
            </View>
          ) : null}
        </View>
      )}
    </Card>
  );
}

function Initials({ name }: { name: string }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <View style={styles.initials}>
      <Text style={styles.initialsText} color={colors.white} maxFontSizeMultiplier={1.2}>
        {letters}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { gap: space.md },
  credit: { padding: space.xl, gap: space.md },
  creditTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  bar: {
    flexDirection: 'row',
    gap: 2,
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.menuLine,
  },
  barPart: { height: 10 },
  creditBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  flag: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  initials: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blue,
  },
  initialsText: { fontFamily: fonts.semibold, fontSize: 14 },
});
