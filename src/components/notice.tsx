import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';

import { Txt } from './text';

export function Notice({ children, onPress }: { children: string; onPress?: () => void }) {
  const theme = useTheme();
  const text = (
    <Txt size={15} weight={onPress ? 'medium' : 'regular'} color={theme.noticeText}>
      {children}
    </Txt>
  );
  const box = [styles.box, { backgroundColor: theme.notice }];
  return onPress ? (
    <Pressable style={box} onPress={onPress} accessibilityRole="button" accessibilityLabel={children}>
      {text}
    </Pressable>
  ) : (
    <View style={box} accessibilityRole="alert">
      {text}
    </View>
  );
}

const styles = StyleSheet.create({ box: { paddingHorizontal: Spacing.md, paddingVertical: 14, borderRadius: 12 } });
