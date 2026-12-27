import { NotFound } from '@/components/not-found';
import { useI18n } from '@/i18n';

/** For an address that no screen has. */
export default function UnknownScreen() {
  const { t } = useI18n();
  return <NotFound text={t.screenNotFound} />;
}
