import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { Button } from './button';
import type { IconName } from './icon';
import { Txt } from './text';

export function Empty({ title, body, action }: { title: string; body: string; action: { label: string; icon: IconName; onPress: () => void } }) {
  return (
    <View style={styles.box}>
      <Txt size="title" weight="semibold">
        {title}
      </Txt>
      <Txt muted style={styles.body}>
        {body}
      </Txt>
      <Button {...action} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { paddingTop: Spacing.lg, gap: Spacing.sm }, body: { marginBottom: Spacing.md } });
