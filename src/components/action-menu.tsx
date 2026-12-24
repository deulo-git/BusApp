import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Icon, type IconName } from './icon';
import { Txt } from './text';

export type RowAction = { label: string; icon: IconName; onPress: () => void; destructive?: boolean };

/** What can be done with a row, from the bottom edge. iOS has its own menu for this. */
export function ActionMenu({ title, actions, open, onClose }: { title: string; actions: RowAction[]; open: boolean; onClose: () => void }) {
  const theme = useTheme();
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.screen}>
        <Pressable style={styles.shade} onPress={onClose} accessibilityRole="button" accessibilityLabel={t.close} />
        <View style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: bottom + Spacing.md }]}>
          <Txt weight="semibold" muted style={styles.title} accessibilityRole="header">
            {title}
          </Txt>
          {actions.map(({ label, icon, onPress, destructive }) => {
            const color = destructive ? theme.danger : theme.text;
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => {
                  onClose();
                  onPress();
                }}
                style={({ pressed }) => [styles.action, { backgroundColor: pressed ? theme.tint : undefined }]}>
                <Icon name={icon} color={color} />
                <Txt color={color}>{label}</Txt>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { width: '100%', maxWidth: 520, alignSelf: 'center', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: Spacing.lg },
  title: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
  action: { minHeight: 56, paddingHorizontal: Spacing.lg, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
