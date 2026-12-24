import { network } from '@/data';
import { useI18n } from '@/i18n';
import { isDataExpired } from '@/lib/schedule';

import { Notice } from './notice';

/** What the rider must know before trusting any time: that the data is a sample, or old. */
export function HomeNotices({ now }: { now: Date }) {
  const { t } = useI18n();
  return (
    <>
      {network.isSample ? <Notice>{t.sampleData}</Notice> : null}
      {isDataExpired(network, now) ? <Notice>{t.expired}</Notice> : null}
    </>
  );
}
