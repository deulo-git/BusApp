import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { IconButton } from './button';
import type { IconName } from './icon';
import { Txt } from './text';

/** The name of a screen, on the page itself: the bar over it only says how to go back. */
export function PageTitle({ children, action }: { children: string; action?: { icon: IconName; label: string; onPress: () => void } }) {
  return (
    <View style={styles.row}>
      <Txt size="title" weight="semibold" accessibilityRole="header" style={styles.text}>
        {children}
      </Txt>
      {action ? <IconButton name={action.icon} label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  text: { flex: 1 },
});
