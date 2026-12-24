import { StyleSheet, View } from 'react-native';

import { useI18n } from '@/i18n';
import { textOn } from '@/lib/color';
import type { Route } from '@/lib/types';

import { Txt } from './text';

export function LineBadge({ route, large = false, size }: { route: Route; large?: boolean; /** Text size, when neither fits. */ size?: number }) {
  const { t } = useI18n();
  return (
    <View
      style={[styles.badge, large && styles.large, { backgroundColor: `#${route.color}` }]}
      accessible
      accessibilityLabel={t.lineNamed(route.shortName)}>
      <Txt size={size ?? (large ? 24 : 19)} weight="semibold" color={textOn(route.color)}>
        {route.shortName}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { minWidth: 44, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, alignItems: 'center' },
  large: { minWidth: 64, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8 },
});
