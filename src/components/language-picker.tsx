import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { LANGUAGE_NAMES, type Language } from '@/i18n/strings';
import { useSettings } from '@/lib/settings';

import { Flag } from './flag';
import { Icon } from './icon';
import { Txt } from './text';

const OPTIONS: ('auto' | Language)[] = ['auto', 'ca', 'es', 'en'];

export function LanguagePicker() {
  const theme = useTheme();
  const { t } = useI18n();
  const { settings, update } = useSettings();
  return (
    <View accessibilityRole="radiogroup">
      {OPTIONS.map((option) => {
        const selected = settings.language === option;
        const label = option === 'auto' ? t.deviceLanguage : LANGUAGE_NAMES[option];
        return (
          <Pressable
            key={option}
            onPress={() => update({ language: option })}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            style={({ pressed }) => [styles.row, { borderBottomColor: theme.border, opacity: pressed ? 0.6 : 1 }]}>
            <View style={styles.flag}>{option === 'auto' ? <Icon name="phone" /> : <Flag language={option} />}</View>
            <Txt weight={selected ? 'semibold' : 'regular'} style={styles.name}>
              {label}
            </Txt>
            {selected ? <Icon name="check" color={theme.accent} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  flag: { width: 36, alignItems: 'center' },
  name: { flex: 1 },
});
