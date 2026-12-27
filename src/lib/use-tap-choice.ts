import { type Href, router } from 'expo-router';

import type { RowAction } from '@/components/action-menu';
import { useI18n } from '@/i18n';

import { useSettings } from './settings';

/**
 * A favourite has two screens: everything about it and its counter. Touching it opens the
 * one chosen in the settings; the other is for the button beside it and the menu.
 */
export function useTapChoice(details: Href, /** Without a line that goes there, there is nothing to count. */ counter: Href | null): { href: Href; other: RowAction | null } {
  const { t } = useI18n();
  const { favouriteTap } = useSettings().settings;
  if (!counter) return { href: details, other: null };
  return favouriteTap === 'counter'
    ? { href: counter, other: { label: t.seeDetails, icon: 'info', onPress: () => router.push(details) } }
    : { href: details, other: { label: t.bigCounter, icon: 'expand', onPress: () => router.push(counter) } };
}
