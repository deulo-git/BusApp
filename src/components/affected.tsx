import { router } from 'expo-router';

import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { shortDate } from '@/i18n/dates';
import { effectsOn } from '@/lib/notices';
import { toGtfsDate } from '@/lib/service-day';

import { Notice } from './notice';

/** Explains the warning sign on the times shown: one box per notice, with what changes on those days. */
export function Affected({ days, lines }: { days: (Date | undefined)[]; lines?: string[] }) {
  const { language, t } = useI18n();
  const dates = [...new Set(days.filter((d) => d !== undefined).map(toGtfsDate))].sort();
  const effects = dates.flatMap((date) => effectsOn(notices, date, lines));
  return [...new Set(effects.map((e) => e.notice))].map((notice) => (
    <Notice key={notice.id} title={t.mayAffect(notice.title[language])} onPress={() => router.push('/incidencies')}>
      {effects
        .filter((e) => e.notice === notice)
        .map(({ effect }) => `${shortDate(effect.date)}: ${effect.text[language]}`)
        .join('\n')}
    </Notice>
  ));
}
