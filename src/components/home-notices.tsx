import { network } from '@/data';
import { useI18n } from '@/i18n';
import { isDataExpired } from '@/lib/schedule';

import { Affected } from './affected';
import { Notice } from './notice';

/** What the rider must know before trusting the times: sample or old data, and changes on the days shown. */
export function HomeNotices({ now, days }: { now: Date; days: (Date | undefined)[] }) {
  const { t } = useI18n();
  return (
    <>
      {network.isSample ? <Notice>{t.sampleData}</Notice> : null}
      {isDataExpired(network, now) ? <Notice>{t.expired}</Notice> : null}
      <Affected days={[now, ...days]} />
    </>
  );
}
