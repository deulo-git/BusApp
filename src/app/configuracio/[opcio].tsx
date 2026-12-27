import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { playAlarm } from '@/components/alarm-host';
import { Flag } from '@/components/flag';
import { Icon, type IconName } from '@/components/icon';
import { NotFound } from '@/components/not-found';
import { Page } from '@/components/screen';
import { ChoiceRow, Group } from '@/components/settings-list';
import { Txt } from '@/components/text';
import { ScreenHeading } from '@/components/top-bar';
import { Colors, Spacing, useTheme } from '@/constants/theme';
import { TONE_NAMES } from '@/constants/tones';
import { useI18n } from '@/i18n';
import { LANGUAGE_NAMES, type Language } from '@/i18n/strings';
import { MIN_SAMPLES } from '@/lib/punctuality';
import { MIN_STOPS } from '@/lib/ride';
import { ALARM_SECONDS, FAVOURITE_TAPS, THEMES, type Settings, useSettings } from '@/lib/settings';

const LANGUAGES: Settings['language'][] = ['auto', ...(Object.keys(LANGUAGE_NAMES) as Language[])];

/** The colours of a theme at a glance: its background around its main colour. */
function Swatch({ theme }: { theme: keyof typeof Colors }) {
  const { background, accent, control } = Colors[theme];
  return (
    <View style={[styles.swatch, { backgroundColor: background, borderColor: control }]}>
      <View style={[styles.dot, { backgroundColor: accent }]} />
    </View>
  );
}

/** One part of an explanation. */
function Point({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.point}>
      <View style={[styles.icon, { backgroundColor: theme.tint }]}>
        <Icon name={icon} size={20} color={theme.accent} />
      </View>
      <View style={styles.texts}>
        <Txt weight="semibold" accessibilityRole="header">
          {title}
        </Txt>
        <Txt muted>{text}</Txt>
      </View>
    </View>
  );
}

/** One setting with several values to choose from. */
export default function SettingScreen() {
  const { opcio } = useLocalSearchParams<{ opcio: string }>();
  const { t } = useI18n();
  const { settings, update } = useSettings();

  if (opcio === 'tema') {
    return (
      <Page>
        <ScreenHeading title={t.theme} />
        <Group radio>
          {THEMES.map((theme) => (
            <ChoiceRow
              key={theme}
              icon="phone"
              mark={theme === 'auto' ? undefined : <Swatch theme={theme} />}
              label={t.themes[theme]}
              selected={settings.theme === theme}
              onPress={() => update({ theme })}
            />
          ))}
        </Group>
      </Page>
    );
  }
  if (opcio === 'idioma') {
    return (
      <Page>
        <ScreenHeading title={t.language} />
        <Group radio>
          {LANGUAGES.map((language) => (
            <ChoiceRow
              key={language}
              icon="phone"
              mark={language === 'auto' ? undefined : <Flag language={language} />}
              label={language === 'auto' ? t.asDevice : LANGUAGE_NAMES[language]}
              selected={settings.language === language}
              onPress={() => update({ language })}
            />
          ))}
        </Group>
      </Page>
    );
  }
  if (opcio === 'preferits') {
    return (
      <Page>
        <ScreenHeading title={t.favouriteTap} />
        <Group radio note={t.favouriteTapHelp}>
          {FAVOURITE_TAPS.map((favouriteTap) => (
            <ChoiceRow
              key={favouriteTap}
              icon={favouriteTap === 'counter' ? 'expand' : 'info'}
              label={t.favouriteTaps[favouriteTap]}
              selected={settings.favouriteTap === favouriteTap}
              onPress={() => update({ favouriteTap })}
            />
          ))}
        </Group>
      </Page>
    );
  }
  if (opcio === 'to') {
    return (
      <Page>
        <ScreenHeading title={t.tone} />
        <Group radio note={t.toneHelp}>
          {TONE_NAMES.map((alarmTone) => (
            <ChoiceRow
              key={alarmTone}
              icon="music"
              label={t.tones[alarmTone]}
              selected={settings.alarmTone === alarmTone}
              onPress={() => {
                update({ alarmTone });
                playAlarm(alarmTone);
              }}
            />
          ))}
        </Group>
      </Page>
    );
  }
  if (opcio === 'durada') {
    return (
      <Page>
        <ScreenHeading title={t.ringTime} />
        <Group radio note={t.ringTimeHelp}>
          {ALARM_SECONDS.map((alarmSeconds) => (
            <ChoiceRow key={alarmSeconds} icon="timer" label={t.seconds(alarmSeconds)} selected={settings.alarmSeconds === alarmSeconds} onPress={() => update({ alarmSeconds })} />
          ))}
        </Group>
      </Page>
    );
  }
  if (opcio === 'puntualitat') {
    const { why, how, ask, result, privacy } = t.rideExplained;
    return (
      <Page>
        <ScreenHeading title={t.punctuality} />
        <View style={styles.points}>
          <Point icon="timer" title={why.title} text={why.text} />
          <Point icon="route" title={how.title} text={how.text(MIN_STOPS)} />
          <Point icon="bus" title={ask.title} text={ask.text} />
          <Point icon="check" title={result.title} text={result.text(MIN_SAMPLES)} />
          <Point icon="lock" title={privacy.title} text={privacy.text} />
        </View>
      </Page>
    );
  }
  return <NotFound text={t.settingNotFound} />;
}

const styles = StyleSheet.create({
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  points: { gap: Spacing.lg, paddingTop: Spacing.sm },
  point: { flexDirection: 'row', gap: Spacing.md },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: Spacing.xs },
  dot: { width: 14, height: 14, borderRadius: 7 },
});
