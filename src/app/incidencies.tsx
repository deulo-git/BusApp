import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { LineBadge } from '@/components/line-badge';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { notices, reviewedAt } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { dayAndTime, shortDate } from '@/i18n/dates';
import { type Notice, currentNotices, pastNotices } from '@/lib/notices';
import { toGtfsDate } from '@/lib/service-day';

const OFFICIAL = 'https://web2.girona.cat/tmg/cat/index.php';
const OFFICIAL_SALT = 'https://www.teisa-bus.com/ca/actualitat';
const OFFICIAL_LIVE = 'https://web2.girona.cat/appbus/cat/index.php';

function NoticeItem({ notice, today }: { notice: Notice; today: string }) {
  const theme = useTheme();
  const { language, t } = useI18n();
  const { from, to, lines, effects } = notice;
  const title = notice.title[language];
  const ahead = effects.filter((e) => e.date >= today);
  const day = (ahead.find((e) => e.holiday) ?? ahead[0])?.date;
  return (
    <View style={[styles.notice, { borderBottomColor: theme.border }]}>
      <Txt size="small" muted>
        {from === to ? shortDate(from) : `${shortDate(from)} – ${shortDate(to)}`}
      </Txt>
      <Txt size="heading" weight="semibold">
        {effects.length > 0 ? t.mayAffect(title) : title}
      </Txt>
      {lines.length > 0 ? (
        <View style={styles.lines}>
          {network.routes
            .filter((r) => lines.includes(r.shortName))
            .map((r) =>
              day ? (
                <Pressable
                  key={r.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.timetable}: ${t.lineNamed(r.shortName)}`}
                  onPress={() => router.push({ pathname: '/linia/[id]', params: { id: r.id, day } })}
                  style={({ pressed }) => [styles.line, { opacity: pressed ? 0.6 : 1 }]}>
                  <LineBadge route={r} />
                </Pressable>
              ) : (
                <LineBadge key={r.id} route={r} />
              ),
            )}
        </View>
      ) : null}
      {day ? (
        <Txt size="small" muted>
          {t.touchLine}
        </Txt>
      ) : null}
      {notice.body ? <Txt>{notice.body[language]}</Txt> : null}
      {effects.map((e) => (
        <View key={e.date} style={styles.day}>
          <Txt weight="semibold" muted={e.date < today} style={styles.date}>
            {e.date === today ? t.today : shortDate(e.date)}
          </Txt>
          <Txt muted={e.date < today} style={styles.text}>
            {e.text[language]}
          </Txt>
        </View>
      ))}
      <Txt size="small" muted>
        {t.updatedAt(...dayAndTime(notice.updated))}
      </Txt>
    </View>
  );
}

export default function NoticesScreen() {
  const { t } = useI18n();
  const now = new Date();
  const today = toGtfsDate(now);
  const current = currentNotices(notices, now);
  const past = pastNotices(notices, now);
  return (
    <Page>
      <Txt size="small" muted>
        {t.reviewedAt(...dayAndTime(reviewedAt))}
      </Txt>
      {current.length === 0 ? <Txt>{t.noNotices}</Txt> : null}
      {current.map((n) => (
        <NoticeItem key={n.id} notice={n} today={today} />
      ))}
      {past.length > 0 ? (
        <Txt size="title" weight="semibold" accessibilityRole="header" style={styles.past}>
          {t.pastNotices}
        </Txt>
      ) : null}
      {past.map((n) => (
        <NoticeItem key={n.id} notice={n} today={today} />
      ))}
      <Txt size="small" muted>
        {t.noticesHelp}
      </Txt>
      <Button label={t.officialNotices} kind="outline" onPress={() => Linking.openURL(OFFICIAL)} />
      <Button label={t.officialNoticesSalt} kind="outline" onPress={() => Linking.openURL(OFFICIAL_SALT)} />
      <Button label={t.officialLive} kind="outline" onPress={() => Linking.openURL(OFFICIAL_LIVE)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  notice: { gap: Spacing.sm, paddingBottom: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  lines: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  line: { minHeight: 44, justifyContent: 'center' },
  day: { flexDirection: 'row', gap: Spacing.md },
  date: { minWidth: 52, fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
  past: { marginTop: Spacing.md },
});
