import { StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';

import { Txt } from './text';

/** Something wrong with the data itself, which touches every time shown. */
export function Notice({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.notice }]} accessibilityRole="alert">
      <Txt size={15} color={theme.noticeText}>
        {children}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({ box: { paddingHorizontal: Spacing.md, paddingVertical: 14, borderRadius: 12 } });
