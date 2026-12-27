import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { playAlarm } from '@/components/alarm-host';
import { PageTitle } from '@/components/page-title';
import { Page } from '@/components/screen';
import { Group, LinkRow, Row, ToggleRow } from '@/components/settings-list';
import { AlarmStepper } from '@/components/stepper';
import { network } from '@/data';
import { useI18n } from '@/i18n';
import { fullDate } from '@/i18n/dates';
import { LANGUAGE_NAMES } from '@/i18n/strings';
import { needsExactAlarms, requestExactAlarms } from '@/lib/alarms';
import { useObservations } from '@/lib/observations';
import { useSettings } from '@/lib/settings';

const open = (option: 'tema' | 'idioma' | 'to' | 'durada' | 'puntualitat' | 'preferits') => router.push({ pathname: '/configuracio/[opcio]', params: { opcio: option } });

export default function SettingsScreen() {
  const { language, t } = useI18n();
  const { settings, update } = useSettings();
  const { observations, clear } = useObservations();
  const [inexact, setInexact] = useState(false);
  useEffect(() => {
    needsExactAlarms().then(setInexact, () => {});
  }, []);
  const allowExact = () => requestExactAlarms().then((granted) => setInexact(!granted), () => {});

  return (
    <Page>
      <PageTitle>{t.settings}</PageTitle>
      <Group title={t.appearance}>
        <LinkRow icon="palette" label={t.theme} value={t.themes[settings.theme]} onPress={() => open('tema')} />
        <LinkRow icon="globe" label={t.language} value={settings.language === 'auto' ? t.asDevice : LANGUAGE_NAMES[settings.language]} onPress={() => open('idioma')} />
      </Group>
      <Group title={t.favourites}>
        <LinkRow icon="star" label={t.favouriteTap} value={t.favouriteTaps[settings.favouriteTap]} onPress={() => open('preferits')} />
      </Group>
      <Group title={t.alarm} note={settings.alarmSound ? t.alarmHelp : t.alarmSilent}>
        <Row icon="bell" label={t.alarmMinutes}>
          <AlarmStepper />
        </Row>
        {inexact ? <LinkRow icon="notice" label={t.exactAlarms} onPress={allowExact} /> : null}
        <ToggleRow icon="sound" label={t.alarmSound} value={settings.alarmSound} onChange={(alarmSound) => update({ alarmSound })} />
        {settings.alarmSound ? <LinkRow icon="music" label={t.tone} value={t.tones[settings.alarmTone]} onPress={() => open('to')} /> : null}
        {settings.alarmSound ? <LinkRow icon="timer" label={t.ringTime} value={t.seconds(settings.alarmSeconds)} onPress={() => open('durada')} /> : null}
        {settings.alarmSound ? <LinkRow icon="play" label={t.testSound} onPress={() => playAlarm(settings.alarmTone)} /> : null}
      </Group>
      <Group title={t.punctuality} note={t.ridePrivacy}>
        <ToggleRow icon="bus" label={t.rideDetection} value={settings.rideDetection} onChange={(rideDetection) => update({ rideDetection })} />
        <LinkRow icon="info" label={t.rideHelp} opens onPress={() => open('puntualitat')} />
        <Row icon={observations.length > 0 ? 'check' : 'timer'} label={t.busesSeen(observations.length)} />
        {observations.length > 0 ? <LinkRow icon="trash" danger label={t.clearSeen} onPress={clear} /> : null}
      </Group>
      <Group title={t.data} note={`${t.scheduled} ${t.source}`}>
        <Row icon="calendar" label={t.validUntil(fullDate(network.validUntil, language))} />
      </Group>
    </Page>
  );
}
