import { type ComponentProps, type ReactNode, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { colors, fonts, radius, size } from '@/theme';

import { Icon } from './Icon';
import { Text } from './Text';

type TextInputProps = ComponentProps<typeof TextInput>;

type FormFieldProps = TextInputProps & {
  label: string;
  /** Something on the right, such as a Show button for a password. */
  right?: ReactNode;
};

/** 64 px field with its label inside, for forms. */
export function FormField({ label, right, style, onFocus, onBlur, ...input }: FormFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.form, focused && styles.formFocused]}>
      <View style={styles.formText}>
        <Text variant="label" color={colors.grey}>
          {label}
        </Text>
        <TextInput
          accessibilityLabel={label}
          {...input}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.formInput, style]}
        />
      </View>
      {right}
    </View>
  );
}

type SearchFieldProps = Omit<TextInputProps, 'style'> & { placeholder: string };

/** 52 px white search box for the bottom bar. */
export function SearchField(props: SearchFieldProps) {
  return (
    <View style={styles.search}>
      <Icon name="search" size={22} color={colors.grey} />
      <TextInput
        accessibilityLabel={props.placeholder}
        placeholderTextColor={colors.grey}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        {...props}
        style={styles.searchInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    height: size.field,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.fieldLine,
    backgroundColor: colors.mist,
    paddingLeft: 17,
    paddingRight: 7,
    flexDirection: 'row',
    alignItems: 'center',
  },
  // The border grows by 1, so the padding shrinks by 1 and the text stays still.
  formFocused: { borderWidth: 2, borderColor: colors.blue, paddingLeft: 16, paddingRight: 6 },
  formText: { flex: 1, minWidth: 0 },
  formInput: {
    height: 26,
    padding: 0,
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.black,
    includeFontPadding: false,
  },
  search: {
    flex: 1,
    minWidth: 0,
    height: size.button,
    borderRadius: radius.round,
    paddingHorizontal: 18,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    height: 48,
    padding: 0,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.black,
    includeFontPadding: false,
  },
});
