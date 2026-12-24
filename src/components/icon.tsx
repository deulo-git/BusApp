import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useTheme } from '@/constants/theme';

type Glyph = Exclude<SymbolViewProps['name'], string>;

/** SF Symbols on iOS, Material Symbols on Android. */
const ICONS = {
  star: { ios: 'star', android: 'star', web: 'star' },
  starOn: { ios: 'star.fill', android: 'star', web: 'star' },
  route: { ios: 'point.topleft.down.to.point.bottomright.curvepath', android: 'route', web: 'route' },
  pin: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  notice: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  expand: { ios: 'arrow.up.left.and.arrow.down.right', android: 'open_in_full', web: 'open_in_full' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  remove: { ios: 'minus', android: 'remove', web: 'remove' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  bellOn: { ios: 'bell.fill', android: 'notifications_active', web: 'notifications_active' },
  swap: { ios: 'arrow.up.arrow.down', android: 'swap_vert', web: 'swap_vert' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
} satisfies Record<string, Glyph>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const theme = useTheme();
  return <SymbolView name={ICONS[name]} size={size} tintColor={color ?? theme.text} />;
}
