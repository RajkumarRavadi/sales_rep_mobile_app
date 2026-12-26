import type { ReactNode } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/Card';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { colors, radius, size, space } from '@/theme';

/** Opens a phone, WhatsApp or maps link, or says why it could not. */
export function openLink(url: string, failure: string) {
  Linking.openURL(url).catch(() => Alert.alert(failure));
}

type Tone = 'blue' | 'orange' | 'grey' | 'green';

const toneColors: Record<Tone, { ink: string; fill: string }> = {
  blue: { ink: colors.blue, fill: colors.lightBlue },
  orange: { ink: colors.orange, fill: colors.lightOrange },
  grey: { ink: colors.black, fill: colors.mist },
  green: { ink: colors.green, fill: colors.lightGreen },
};

/** 44 px rounded square with an icon, at the start of a row or tile. */
export function IconTile({ icon, tone = 'blue', box = 44 }: { icon: IconName; tone?: Tone; box?: number }) {
  const { ink, fill } = toneColors[tone];
  return (
    <View style={[styles.iconTile, { width: box, height: box, backgroundColor: fill }]}>
      <Icon name={icon} size={22} color={ink} />
    </View>
  );
}

type CircleButtonProps = { icon: IconName; label: string; onPress?: () => void; tone?: Tone };

/** 36 px round action in a 44 px touch area: call, WhatsApp, directions. */
export function CircleButton({ icon, label, onPress, tone = 'grey' }: CircleButtonProps) {
  const { ink, fill } = toneColors[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
    >
      <View style={[styles.circle, { backgroundColor: fill }]}>
        <Icon name={icon} size={20} color={ink} />
      </View>
    </Pressable>
  );
}

type InfoRowProps = {
  lead: ReactNode;
  title: string;
  detail?: string | null;
  detailColor?: string;
  actions?: ReactNode;
};

/** A line in a card: icon or picture, a bold line, a grey line, and buttons on the right. */
export function InfoRow({ lead, title, detail, detailColor = colors.grey, actions }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      {lead}
      <View accessible style={styles.infoText}>
        <Text variant="row" numberOfLines={2}>
          {title}
        </Text>
        {detail ? (
          <Text variant="detail" color={detailColor} style={styles.infoDetail}>
            {detail}
          </Text>
        ) : null}
      </View>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
}

/** White card with a 16 px title, holding rows. */
export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <Card style={styles.section}>
      {title ? (
        <Text variant="row" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {children}
    </Card>
  );
}

type StatTileProps = { icon: IconName; value: string; label: string; tone?: Tone };

/** Half-width tile: a big value and what it means. */
export function StatTile({ icon, value, label, tone = 'blue' }: StatTileProps) {
  return (
    <Card accessible accessibilityLabel={`${value} ${label}`} style={styles.tile}>
      <IconTile icon={icon} tone={tone} />
      <View style={styles.tileText}>
        <Text variant="heading" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {value}
        </Text>
        <Text variant="detail" color={colors.grey} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Card>
  );
}

/** Two tiles side by side. Odd tiles leave an empty half. */
export function TileGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

type SwitchProps<T extends string> = {
  options: { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
};

/** A small two- or three-way switch: Orders / Invoices, 5 months / 10 months. */
export function Switch<T extends string>({ options, value, onChange, label }: SwitchProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.switch}>
      {options.map((option) => {
        const on = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(option.id)}
            style={styles.switchTouch}
          >
            <View style={[styles.switchFill, on && styles.switchOn]}>
              <Text variant="control" color={on ? colors.blue : colors.grey} maxFontSizeMultiplier={1.3}>
                {option.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  iconTile: { borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  touch: { width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 36, height: 36, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  infoText: { flex: 1, minWidth: 0 },
  infoDetail: { marginTop: 2 },
  actions: { flexDirection: 'row', marginRight: -4 },
  section: { padding: space.xl, gap: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 0,
    paddingVertical: space.md,
    paddingLeft: space.md,
    paddingRight: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  tileText: { flex: 1, minWidth: 0 },
  switch: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    height: size.touch,
    paddingHorizontal: 4,
    borderRadius: radius.round,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  switchTouch: { height: size.touch, justifyContent: 'center', paddingHorizontal: 2 },
  switchFill: { height: 36, borderRadius: 18, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  switchOn: { backgroundColor: colors.lightBlue },
});
