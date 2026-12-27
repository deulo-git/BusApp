import { type ComponentRef, type Ref, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { Fonts, Spacing, Type, useTheme } from '@/constants/theme';

/**
 * Whether the user is typing, to make room for results. On the web, clicking a result takes
 * the focus away first: changing the layout right then would move it from under the pointer.
 */
export function useTyping(query: string) {
  const [focused, setFocused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const set = (value: boolean, delay = 0) => {
    clearTimeout(timer.current);
    if (delay) timer.current = setTimeout(() => setFocused(value), delay);
    else setFocused(value);
  };
  const web = Platform.OS === 'web';
  return {
    typing: focused || (web && query.trim() !== ''),
    stop: () => set(false),
    onFocus: () => set(true),
    onBlur: () => set(false, web ? 400 : 0),
  };
}

/** `bare` goes inside a box that already has its own edge. */
export function SearchField({ label, bare = false, ...rest }: TextInputProps & { ref?: Ref<ComponentRef<typeof TextInput>>; label: string; bare?: boolean }) {
  const theme = useTheme();
  return (
    <TextInput
      returnKeyType="search"
      {...rest}
      placeholderTextColor={theme.textSecondary}
      accessibilityLabel={label}
      autoCorrect={false}
      style={[styles.text, { color: theme.text }, bare ? styles.bare : [styles.input, { backgroundColor: theme.card, borderColor: theme.control }]]}
    />
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: Fonts.regular, fontSize: Type.body },
  // The box around shows the focus, so the browser does not draw another one inside.
  bare: { minHeight: 28, padding: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.md, paddingVertical: 14 },
});
