import { Linking, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { LineBadge } from '@/components/line-badge';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { notices } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { currentNotices } from '@/lib/notices';

const OFFICIAL = 'https://web2.girona.cat/tmg/cat/index.php';
const OFFICIAL_LIVE = 'https://web2.girona.cat/appbus/cat/index.php';

const shortDate = (date: string) => `${Number(date.slice(6))}/${Number(date.slice(4, 6))}`;

export default function NoticesScreen() {
  const theme = useTheme();
  const { language, t } = useI18n();
  const current = currentNotices(notices, new Date());
  return (
    <Page>
      {current.length === 0 ? <Txt>{t.noNotices}</Txt> : null}
      {current.map((n) => (
        <View key={n.id} style={[styles.notice, { borderBottomColor: theme.border }]}>
          <Txt size="small" muted>
            {n.from === n.to ? shortDate(n.from) : `${shortDate(n.from)} – ${shortDate(n.to)}`}
          </Txt>
          <Txt size="heading" weight="semibold">
            {n.title[language]}
          </Txt>
          {n.lines.length > 0 ? (
            <View style={styles.lines}>
              {network.routes
                .filter((r) => n.lines.includes(r.shortName))
                .map((r) => (
                  <LineBadge key={r.id} route={r} />
                ))}
            </View>
          ) : null}
          <Txt>{n.body[language]}</Txt>
        </View>
      ))}
      <Txt size="small" muted>
        {t.noticesHelp}
      </Txt>
      <Button label={t.officialNotices} kind="outline" onPress={() => Linking.openURL(OFFICIAL)} />
      <Button label={t.officialLive} kind="outline" onPress={() => Linking.openURL(OFFICIAL_LIVE)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  notice: { gap: Spacing.sm, paddingBottom: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  lines: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
});
