import { StyleSheet, Text, View } from 'react-native';

import type { Route } from '@/lib/types';

export function LineBadge({ route, large = false }: { route: Route; large?: boolean }) {
  return (
    <View
      style={[styles.badge, large && styles.large, { backgroundColor: `#${route.color}` }]}
      accessibilityLabel={`Línia ${route.shortName}`}>
      <Text style={[styles.text, large && styles.largeText, { color: `#${route.textColor}` }]}>
        {route.shortName}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 40,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
  },
  large: { minWidth: 56, paddingVertical: 8, borderRadius: 10 },
  text: { fontSize: 16, fontWeight: '700' },
  largeText: { fontSize: 22 },
});
