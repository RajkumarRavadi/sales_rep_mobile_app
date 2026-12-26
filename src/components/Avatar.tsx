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

type Props = { name: string; source: ImageSource | null; size?: number };

/** 44 px logo (or `size`), or the first letters of the name when there is no logo or it fails to load. */
export function Avatar({ name, source, size = 44 }: Props) {
  const box = { width: size, height: size, borderRadius: size > 44 ? 18 : radius.logo };
  const [failedUri, setFailedUri] = useState<string>();
  if (source && source.uri !== failedUri) {
    return (
      <Image
        source={source}
        recyclingKey={source.uri}
        contentFit="cover"
        onError={() => setFailedUri(source.uri)}
        accessible={false}
        style={box}
      />
    );
  }
  return (
    <View style={[box, styles.letters]}>
      <Text variant={size > 44 ? 'heading' : 'detailStrong'} color={colors.blue} maxFontSizeMultiplier={1.2}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  letters: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lightBlue },
});
