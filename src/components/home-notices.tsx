import { router } from 'expo-router';

import { network } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { currentNotices } from '@/lib/notices';
import { isDataExpired, toGtfsDate } from '@/lib/schedule';

import { Notice } from './notice';

/** What the rider must know before trusting the times: sample or old data, and notices in force today. */
export function HomeNotices({ now }: { now: Date }) {
  const { language, t } = useI18n();
  const today = currentNotices(notices, now).filter((n) => n.from <= toGtfsDate(now));
  return (
    <>
      {network.isSample ? <Notice>{t.sampleData}</Notice> : null}
      {isDataExpired(network, now) ? <Notice>{t.expired}</Notice> : null}
      {today.map((n) => (
        <Notice key={n.id} onPress={() => router.push('/incidencies')}>
          {n.title[language]}
        </Notice>
      ))}
    </>
  );
}
