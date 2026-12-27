import { type Href, router } from 'expo-router';

import { useI18n } from '@/i18n';

import { Button } from './button';
import { Page } from './screen';
import { Txt } from './text';

/** For links to something that is not in the data: says so and offers a way on. */
export function NotFound({ text }: { text: string }) {
  const { t } = useI18n();
  return (
    <Page>
      <Txt>{text}</Txt>
      <Button label={t.searchStopOrLine} icon="search" onPress={() => router.replace('/cercar-parada')} />
      <Button label={t.backHome} kind="outline" onPress={() => router.replace('/' as Href)} />
    </Page>
  );
}
