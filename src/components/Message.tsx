import { StyleSheet, View } from 'react-native';

import { colors, radius, size, space } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Props = {
  icon: IconName;
  title: string;
  detail: string;
  /** Orange for a problem, blue for simply nothing to show. */
  tone?: 'problem' | 'calm';
};

/** Big picture, title and one line: empty, no internet and error views. */
export function Message({ icon, title, detail, tone = 'problem' }: Props) {
  const problem = tone === 'problem';
  return (
    <View style={styles.message}>
      <View style={[styles.picture, { backgroundColor: problem ? colors.lightOrange : colors.paleBlue }]}>
        <Icon name={icon} size={64} color={problem ? colors.orange : colors.blue} />
      </View>
      <Text variant="title" accessibilityRole="header" style={styles.centered}>
        {title}
      </Text>
      <Text variant="body" color={colors.grey} style={styles.centered}>
        {detail}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    flex: 1,
    width: '100%',
    maxWidth: size.maxContent,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    paddingVertical: size.screenTop,
    paddingHorizontal: space.xxl,
  },
  picture: {
    width: 132,
    height: 132,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  centered: { textAlign: 'center' },
});
