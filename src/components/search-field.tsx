import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { Fonts, Spacing, Type, useTheme } from '@/constants/theme';

export function SearchField({ label, ...rest }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <TextInput
      {...rest}
      placeholderTextColor={theme.textSecondary}
      accessibilityLabel={label}
      returnKeyType="search"
      autoCorrect={false}
      style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
    />
  );
}

const styles = StyleSheet.create({
  input: { fontFamily: Fonts.regular, fontSize: Type.body, borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.md, paddingVertical: 14 },
});
