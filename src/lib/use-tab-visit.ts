import { usePathname } from 'expo-router';
import { useState } from 'react';

import { TABS } from '@/components/bottom-bar';

/** Goes up each time the rider comes back to a tab from another one, but not from a screen on top of it. */
export function useTabVisit(tab: (typeof TABS)[number]['href']): number {
  const path = usePathname();
  const [visit, setVisit] = useState(0);
  const [left, setLeft] = useState(false);
  if (left && path === tab) {
    setLeft(false);
    setVisit(visit + 1);
  } else if (!left && path !== tab && TABS.some(({ href }) => href === path)) setLeft(true);
  return visit;
}
