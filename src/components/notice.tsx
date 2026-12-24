import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';

import { Icon } from './icon';
import { Txt } from './text';

/** With a title it is a service warning, marked with the same sign as the affected times. */
export function Notice({ title, children, onPress }: { title?: string; children?: string; onPress?: () => void }) {
  const theme = useTheme();
  const content = (
    <>
      {title ? <Icon name="notice" size={22} color={theme.warning} /> : null}
      <View style={styles.texts}>
        {title ? (
          <Txt size={15} weight="semibold" color={theme.noticeText}>
            {title}
          </Txt>
        ) : null}
        {children ? (
          <Txt size={15} color={theme.noticeText}>
            {children}
          </Txt>
        ) : null}
      </View>
    </>
  );
  const box = [styles.box, { backgroundColor: theme.notice }];
  return onPress ? (
    <Pressable style={box} onPress={onPress} accessibilityRole="button" accessibilityLabel={[title, children].filter(Boolean).join('. ')}>
      {content}
    </Pressable>
  ) : (
    <View style={box} accessibilityRole="alert">
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: 14, borderRadius: 12 },
  texts: { flex: 1, gap: 2 },
});
