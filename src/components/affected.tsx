import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Icon } from './icon';

/** Goes beside whatever a notice affects, and nowhere else. Touching it tells why. */
export function AffectedSign({ size = 24, inRow = false }: { size?: number; /** Inside something that is already a button. */ inRow?: boolean }) {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <Pressable
      onPress={() => router.push('/incidencies')}
      // The web does not allow a button inside another.
      accessibilityRole={inRow && Platform.OS === 'web' ? undefined : 'button'}
      accessibilityLabel={t.affected}
      hitSlop={(44 - size) / 2}
      style={({ pressed }) => [styles.sign, { opacity: pressed ? 0.5 : 1 }]}>
      <Icon name="notice" size={size} color={theme.warning} />
    </Pressable>
  );
}

const styles = StyleSheet.create({ sign: { alignItems: 'center', justifyContent: 'center' } });
