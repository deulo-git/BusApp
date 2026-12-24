import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Spacing, useTheme } from '@/constants/theme';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { weekdayAndDate } from '@/i18n/dates';
import { effectsOn } from '@/lib/notices';
import { toGtfsDate } from '@/lib/service-day';

import { Icon } from './icon';
import { Txt } from './text';

/** Which day's timetable to see. Days with changes on the line carry the warning sign. */
export function DayPicker({ days, line, selected, onSelect }: { days: Date[]; line: string; selected: string; onSelect: (day: string) => void }) {
  const theme = useTheme();
  const { language, t } = useI18n();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
      {days.map((date, i) => {
        const day = toGtfsDate(date);
        const label = i === 0 ? t.today : weekdayAndDate(date, language);
        const affected = effectsOn(notices, day, [line]).length > 0;
        return (
          <Pressable
            key={day}
            onPress={() => onSelect(day)}
            accessibilityRole="button"
            accessibilityLabel={affected ? `${label}. ${t.affected}` : label}
            accessibilityState={{ selected: day === selected }}
            style={({ pressed }) => [
              styles.day,
              { borderColor: day === selected ? theme.accent : theme.control, backgroundColor: day === selected ? theme.tint : theme.card, opacity: pressed ? 0.7 : 1 },
            ]}>
            <Txt size={15} weight={day === selected ? 'semibold' : 'regular'}>
              {label}
            </Txt>
            {affected ? <Icon name="notice" size={16} color={theme.warning} /> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // To both edges of the screen, so it is clear that it goes on.
  scroll: { marginHorizontal: -Spacing.lg, flexGrow: 0 },
  row: { gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  day: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.md, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
});
