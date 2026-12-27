import { Children, Fragment, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Txt } from './text';

/** A box with everything about one thing: its title over it, what needs explaining under it. */
export function Group({ title, note, radio = false, children }: { title?: string; note?: string; /** One of its rows is chosen. */ radio?: boolean; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      {title ? (
        <Txt size="small" weight="semibold" muted style={styles.outside} accessibilityRole="header">
          {title}
        </Txt>
      ) : null}
      <View accessibilityRole={radio ? 'radiogroup' : undefined} style={[styles.box, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {Children.toArray(children).map((row, i) => (
          <Fragment key={i}>
            {i > 0 ? <View style={[styles.line, { backgroundColor: theme.border }]} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
      {note ? (
        <Txt size="small" muted style={styles.outside}>
          {note}
        </Txt>
      ) : null}
    </View>
  );
}

type RowProps = { icon?: IconName; /** Instead of the icon. */ mark?: ReactNode; label: string; danger?: boolean; children?: ReactNode };

/** What it is on the left; its value or its control on the right. */
export function Row({ icon, mark, label, danger, children }: RowProps) {
  const theme = useTheme();
  const color = danger ? theme.danger : undefined;
  return (
    <View style={styles.row}>
      {mark || icon ? <View style={styles.mark}>{mark ?? <Icon name={icon!} size={22} color={color ?? theme.accent} />}</View> : null}
      <Txt style={styles.label} color={color}>
        {label}
      </Txt>
      {children}
    </View>
  );
}

/** A row to touch. With `value` it opens the screen to change it; with `opens`, one only to read. */
export function LinkRow({ value, opens = value !== undefined, onPress, ...row }: RowProps & { value?: string; opens?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={value ? `${row.label}: ${value}` : row.label} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      <Row {...row}>
        {value ? <Txt muted>{value}</Txt> : null}
        {opens ? <Icon name="next" size={20} color={theme.textSecondary} /> : null}
      </Row>
    </Pressable>
  );
}

export function ToggleRow({ value, onChange, ...row }: RowProps & { value: boolean; onChange: (value: boolean) => void }) {
  const theme = useTheme();
  return (
    <Row {...row}>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={row.label}
        trackColor={{ true: theme.accent, false: theme.border }}
        thumbColor={value ? theme.onAccent : theme.textSecondary}
        // The web has its own name for the same thing, unknown to the types.
        {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : null)}
      />
    </Row>
  );
}

export function ChoiceRow({ selected, onPress, ...row }: RowProps & { selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={row.label}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      <Row {...row}>{selected ? <Icon name="check" color={theme.accent} /> : null}</Row>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.sm, marginBottom: Spacing.md },
  outside: { paddingHorizontal: Spacing.md },
  box: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  line: { height: StyleSheet.hairlineWidth, marginLeft: Spacing.md },
  row: { minHeight: 56, paddingVertical: Spacing.xs, paddingHorizontal: Spacing.md, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  mark: { width: 28, alignItems: 'center' },
  label: { flex: 1 },
});
