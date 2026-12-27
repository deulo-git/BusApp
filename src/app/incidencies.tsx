import { router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { LineBadge } from '@/components/line-badge';
import { RowIn } from '@/components/row-in';
import { Page } from '@/components/screen';
import { Group, LinkRow } from '@/components/settings-list';
import { Txt } from '@/components/text';
import { Spacing, useTheme } from '@/constants/theme';
import { network } from '@/data';
import { notices, reviewedAt } from '@/data/service-notices';
import { useI18n } from '@/i18n';
import { dayAndTime, dayAndTimeOf, shortDate } from '@/i18n/dates';
import { refreshNotices, useLiveNotices } from '@/lib/live-notices';
import { type Notice, currentNotices, keyOfNotice, pastNotices } from '@/lib/notices';
import { useUnseenNotices } from '@/lib/seen-notices';
import { toGtfsDate } from '@/lib/service-day';
import { type Incident, versionOf } from '@/lib/tmg-incidents';

const OFFICIAL = 'https://web2.girona.cat/tmg/cat/index.php';
const OFFICIAL_SALT = 'https://www.teisa-bus.com/ca/actualitat';
const OFFICIAL_LIVE = 'https://web2.girona.cat/appbus/cat/index.php';

/** One notice: when, what, which lines, and the details under a line. */
function Card({ when, title, isNew, past, lines, children }: { when: string; title: string; isNew?: boolean; past?: boolean; lines?: ReactNode; children?: ReactNode }) {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.card, { backgroundColor: past ? theme.background : theme.card, borderColor: theme.border }]}>
      <View style={styles.when}>
        <Icon name={past ? 'check' : 'notice'} size={18} color={past ? theme.textSecondary : theme.warning} />
        <Txt size="small" weight="medium" muted style={styles.text}>
          {when}
        </Txt>
        {isNew ? (
          <View style={[styles.new, { backgroundColor: theme.accent }]}>
            <Txt size="small" weight="semibold" color={theme.onAccent}>
              {t.newNotice}
            </Txt>
          </View>
        ) : null}
      </View>
      <Txt size={past ? 'body' : 'heading'} weight="semibold" accessibilityRole="header">
        {title}
      </Txt>
      {lines}
      {children}
    </View>
  );
}

function NoticeItem({ notice, today, isNew, past }: { notice: Notice; today: string; isNew?: boolean; past?: boolean }) {
  const theme = useTheme();
  const { language, t } = useI18n();
  const { from, to, lines, effects } = notice;
  const title = notice.title[language];
  const ahead = effects.filter((e) => e.date >= today);
  const day = (ahead.find((e) => e.holiday) ?? ahead[0])?.date;
  const badges =
    lines.length > 0 ? (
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
    ) : null;
  return (
    <Card
      when={from === to ? shortDate(from, language) : `${shortDate(from, language)} – ${shortDate(to, language)}`}
      title={effects.length > 0 ? t.mayAffect(title) : title}
      isNew={isNew}
      past={past}
      lines={badges}>
      {notice.body ? <Txt>{notice.body[language]}</Txt> : null}
      {effects.map((e) => (
        <View key={e.date} style={[styles.day, { borderTopColor: theme.border }]}>
          <Txt weight="semibold" muted={e.date < today} color={e.date === today ? theme.accent : undefined} style={styles.date}>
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
    </Card>
  );
}

/** As TMG wrote it, until the app has its own version. */
function IncidentItem({ incident, isNew }: { incident: Incident; isNew: boolean }) {
  const { t } = useI18n();
  const routes = network.routes.filter((r) => incident.lines.includes(r.shortName));
  const badges =
    routes.length > 0 ? (
      <View style={styles.lines}>
        {routes.map((r) => (
          <LineBadge key={r.id} route={r} />
        ))}
      </View>
    ) : null;
  return (
    <Card when={t.incident} title={incident.title} isNew={isNew} lines={badges}>
      {incident.body ? <Txt>{incident.body}</Txt> : null}
    </Card>
  );
}

export default function NoticesScreen() {
  const { language, t } = useI18n();
  const { checkedAt, fresh, check } = useLiveNotices();
  const { unseen, markSeen } = useUnseenNotices();
  /** Those not seen before this visit: they keep their mark until the screen closes. */
  const [news, setNews] = useState<string[]>([]);
  const missing = unseen.filter((key) => !news.includes(key));
  if (missing.length > 0) setNews([...news, ...missing]);
  useFocusEffect(useCallback(() => markSeen(news), [markSeen, news]));
  useEffect(() => {
    refreshNotices();
  }, []);
  const now = new Date();
  const today = toGtfsDate(now);
  const current = currentNotices(notices, now);
  const past = pastNotices(notices, now);
  return (
    <Page>
      <View style={styles.heading}>
        <Txt size="title" weight="semibold" accessibilityRole="header">
          {t.notices}
        </Txt>
        <Txt size="small" muted>
          {[
            check === 'checking' ? t.checking : check === 'failed' ? t.checkFailed : null,
            checkedAt && check !== 'checking' ? t.checkedAt(...dayAndTimeOf(checkedAt, language)) : null,
            checkedAt ? null : t.reviewedAt(...dayAndTime(reviewedAt, language)),
          ]
            .filter(Boolean)
            .join(' ')}
        </Txt>
      </View>
      {current.length === 0 && fresh.length === 0 ? <Txt>{t.noNotices}</Txt> : null}
      {fresh.map((incident, index) => (
        <RowIn key={incident.id} index={index}>
          <IncidentItem incident={incident} isNew={news.includes(versionOf(incident))} />
        </RowIn>
      ))}
      {current.map((n, index) => (
        <RowIn key={n.id} index={index}>
          <NoticeItem notice={n} today={today} isNew={news.includes(keyOfNotice(n))} />
        </RowIn>
      ))}
      {past.length > 0 ? (
        <Txt size="heading" weight="semibold" accessibilityRole="header" style={styles.section}>
          {t.pastNotices}
        </Txt>
      ) : null}
      {past.map((n) => (
        <NoticeItem key={n.id} notice={n} today={today} past />
      ))}
      <View style={styles.section}>
        <Group title={t.officialSites} note={t.noticesHelp}>
          <LinkRow icon="link" label={t.officialNotices} onPress={() => Linking.openURL(OFFICIAL)} />
          <LinkRow icon="link" label={t.officialNoticesSalt} onPress={() => Linking.openURL(OFFICIAL_SALT)} />
          <LinkRow icon="link" label={t.officialLive} onPress={() => Linking.openURL(OFFICIAL_LIVE)} />
        </Group>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  heading: { gap: Spacing.xs },
  card: { gap: Spacing.sm, padding: Spacing.md, borderRadius: 14, borderWidth: 1 },
  when: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  new: { borderRadius: 10, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  lines: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  line: { minHeight: 44, justifyContent: 'center' },
  day: { flexDirection: 'row', gap: Spacing.md, paddingTop: Spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  date: { minWidth: 104, fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
  section: { marginTop: Spacing.md },
});
