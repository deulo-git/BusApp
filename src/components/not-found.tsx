import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BUS } from '@/constants/pictures';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/i18n';

import { Button } from './button';
import { Page } from './screen';
import { Txt } from './text';

/** For links to something that is not in the app: says so and offers a way on. */
export function NotFound({ text }: { text: string }) {
  const { t } = useI18n();
  return (
    <Page>
      <Image source={BUS} autoplay={false} contentFit="contain" style={styles.bus} accessible={false} />
      <View style={styles.words}>
        <Txt size="wait" weight="semibold" accessibilityRole="header" style={styles.centred}>
          {t.whoops}
        </Txt>
        <Txt muted style={styles.centred}>
          {text}
        </Txt>
      </View>
      <Button label={t.backHome} onPress={() => router.replace('/' as Href)} />
      <Button label={t.search} icon="search" kind="outline" onPress={() => router.replace('/cerca')} />
    </Page>
  );
}

const styles = StyleSheet.create({
  bus: { width: '100%', maxWidth: 300, aspectRatio: 620 / 400, alignSelf: 'center' },
  words: { gap: Spacing.sm, marginBottom: Spacing.md },
  centred: { textAlign: 'center' },
});
