import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Type, useTheme } from '@/constants/theme';

export function Notice({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.notice }]} accessibilityRole="alert">
      <Text style={[styles.text, { color: theme.noticeText }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: Spacing.md, borderRadius: 12 },
  text: { fontSize: Type.small, lineHeight: 20 },
});
