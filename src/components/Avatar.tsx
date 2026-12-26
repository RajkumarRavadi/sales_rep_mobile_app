import { Image, type ImageSource } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { Text } from './Text';

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();

type Props = { name: string; source: ImageSource | null };

/** 44 px logo, or the first letters of the name when there is no logo or it fails to load. */
export function Avatar({ name, source }: Props) {
  const [failedUri, setFailedUri] = useState<string>();
  if (source && source.uri !== failedUri) {
    return (
      <Image
        source={source}
        recyclingKey={source.uri}
        contentFit="cover"
        onError={() => setFailedUri(source.uri)}
        accessible={false}
        style={styles.box}
      />
    );
  }
  return (
    <View style={[styles.box, styles.letters]}>
      <Text variant="detailStrong" color={colors.blue} maxFontSizeMultiplier={1.2}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 44, height: 44, borderRadius: radius.logo },
  letters: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lightBlue },
});
