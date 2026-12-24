import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Spacing, Type, useTheme } from '@/constants/theme';

/** Looks like a field; opens the search screen so the keyboard only appears there. */
export function SearchBar() {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push('/cerca')}
      accessibilityRole="search"
      accessibilityLabel="Cercar parada o línia"
      style={({ pressed }) => [styles.bar, { backgroundColor: theme.card, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={[styles.text, { color: theme.textSecondary }]}>Cercar parada o línia</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { borderRadius: 12, paddingHorizontal: Spacing.md, paddingVertical: 14 },
  text: { fontSize: Type.body },
});
