import { type ReactNode, useEffect, useState } from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';

import { playAlarm } from '@/components/alarm-host';
import { Button } from '@/components/button';
import { LanguagePicker } from '@/components/language-picker';
import { Page } from '@/components/screen';
import { AlarmStepper } from '@/components/stepper';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { useI18n } from '@/i18n';
import { needsExactAlarms, requestExactAlarms } from '@/lib/alarms';
import { useObservations } from '@/lib/observations';
import { useSettings } from '@/lib/settings';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Txt size="heading" weight="semibold" accessibilityRole="header">
        {title}
      </Txt>
      {children}
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <Txt style={styles.label}>{label}</Txt>
      {children}
    </View>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  const theme = useTheme();
  return (
    <Row label={label}>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: theme.accent, false: theme.border }}
        thumbColor={value ? theme.onAccent : theme.textSecondary}
        // The web has its own name for the same thing, unknown to the types.
        {...(Platform.OS === 'web' ? { activeThumbColor: theme.onAccent } : null)}
      />
    </Row>
  );
}

export default function SettingsScreen() {
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const { observations, clear } = useObservations();
  const [inexact, setInexact] = useState(false);
  useEffect(() => {
    needsExactAlarms().then(setInexact, () => {});
  }, []);
  const allowExact = () => requestExactAlarms().then((granted) => setInexact(!granted), () => {});
  const until = network.validUntil;

  return (
    <Page>
      <Section title={t.language}>
        <LanguagePicker />
      </Section>
      <Section title={t.alarm}>
        <Row label={t.alarmMinutes}>
          <AlarmStepper />
        </Row>
        <Toggle label={t.alarmSound} value={settings.alarmSound} onChange={(alarmSound) => update({ alarmSound })} />
        <Txt size="small" muted>
          {t.alarmHelp}
        </Txt>
        {inexact ? <Button label={t.exactAlarms} onPress={allowExact} /> : null}
        <Button label={t.testSound} icon="bell" kind="outline" onPress={() => playAlarm(true)} />
      </Section>
      <Section title={t.punctuality}>
        <Toggle label={t.rideDetection} value={settings.rideDetection} onChange={(rideDetection) => update({ rideDetection })} />
        <Txt size="small" muted>
          {t.rideHelp}
        </Txt>
        <Txt>{t.busesSeen(observations.length)}</Txt>
        {observations.length > 0 ? <Button label={t.clearSeen} kind="outline" onPress={clear} /> : null}
      </Section>
      <Section title={t.data}>
        <Txt>{t.validUntil(`${until.slice(6)}/${until.slice(4, 6)}/${until.slice(0, 4)}`)}</Txt>
        <Txt size="small" muted>
          {t.scheduled}
        </Txt>
        <Txt size="small" muted>
          {t.source}
        </Txt>
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm, marginBottom: Spacing.lg },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  label: { flex: 1 },
});
