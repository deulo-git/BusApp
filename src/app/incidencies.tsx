import { router } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { LineBadge } from '@/components/line-badge';
import { RowIn } from '@/components/row-in';
import { Page } from '@/components/screen';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { notices, reviewedAt } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { dayAndTime, dayAndTimeOf, shortDate } from '@/i18n/dates';
import { refreshNotices, useLiveNotices } from '@/lib/live-notices';
import { type Notice, currentNotices, pastNotices } from '@/lib/notices';
import { toGtfsDate } from '@/lib/service-day';
import type { Incident } from '@/lib/tmg-incidents';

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
        {from === to ? shortDate(from, language) : `${shortDate(from, language)} – ${shortDate(to, language)}`}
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
      {notice.body ? <Txt>{notice.body[language]}</Txt> : null}
      {effects.map((e) => (
        <View key={e.date} style={styles.day}>
          <Txt weight="semibold" muted={e.date < today} style={styles.date}>
            {e.date === today ? t.today : shortDate(e.date, language)}
          </Txt>
          <Txt muted={e.date < today} style={styles.text}>
            {e.text[language]}
          </Txt>
        </View>
      ))}
      <Txt size="small" muted>
        {t.updatedAt(...dayAndTime(notice.updated, language))}
      </Txt>
    </View>
  );
}

/** As TMG wrote it, until the app has its own version. */
function IncidentItem({ incident }: { incident: Incident }) {
  const theme = useTheme();
  const { t } = useI18n();
  const routes = network.routes.filter((r) => incident.lines.includes(r.shortName));
  return (
    <View style={[styles.notice, { borderBottomColor: theme.border }]}>
      <Txt size="small" muted>
        {t.incident}
      </Txt>
      <Txt size="heading" weight="semibold">
        {incident.title}
      </Txt>
      {routes.length > 0 ? (
        <View style={styles.lines}>
          {routes.map((r) => (
            <LineBadge key={r.id} route={r} />
          ))}
        </View>
      ) : null}
      {incident.body ? <Txt>{incident.body}</Txt> : null}
    </View>
  );
}

export default function NoticesScreen() {
  const { language, t } = useI18n();
  const { checkedAt, fresh, check } = useLiveNotices();
  useEffect(() => {
    refreshNotices();
  }, []);
  const now = new Date();
  const today = toGtfsDate(now);
  const current = currentNotices(notices, now);
  const past = pastNotices(notices, now);
  return (
    <Page>
      <Txt size="small" muted>
        {[
          check === 'checking' ? t.checking : check === 'failed' ? t.checkFailed : null,
          checkedAt && check !== 'checking' ? t.checkedAt(...dayAndTimeOf(checkedAt, language)) : null,
          checkedAt ? null : t.reviewedAt(...dayAndTime(reviewedAt, language)),
        ]
          .filter(Boolean)
          .join(' ')}
      </Txt>
      {fresh.map((incident, index) => (
        <RowIn key={incident.id} index={index}>
          <IncidentItem incident={incident} />
        </RowIn>
      ))}
      {current.length === 0 && fresh.length === 0 ? <Txt>{t.noNotices}</Txt> : null}
      {current.map((n, index) => (
        <RowIn key={n.id} index={index}>
          <NoticeItem notice={n} today={today} />
        </RowIn>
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
  date: { minWidth: 104, fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
  past: { marginTop: Spacing.md },
});
