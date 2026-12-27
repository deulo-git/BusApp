import { Image, Platform } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useTheme } from '@/constants/theme';

type Glyph = Exclude<SymbolViewProps['name'], string>;

// Android and the web only have outlined symbols, and the filled font weighs 1.4 MB.
const FILLED_STAR = require('../../assets/images/star-filled.png');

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
  home: { ios: 'house', android: 'home', web: 'home' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  trash: { ios: 'trash', android: 'delete', web: 'delete' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  phone: { ios: 'iphone', android: 'smartphone', web: 'smartphone' },
  palette: { ios: 'paintpalette', android: 'palette', web: 'palette' },
  globe: { ios: 'globe', android: 'language', web: 'language' },
  sound: { ios: 'speaker.wave.2', android: 'volume_up', web: 'volume_up' },
  music: { ios: 'music.note', android: 'music_note', web: 'music_note' },
  timer: { ios: 'timer', android: 'timer', web: 'timer' },
  play: { ios: 'play.circle', android: 'play_circle', web: 'play_circle' },
  bus: { ios: 'bus', android: 'directions_bus', web: 'directions_bus' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  link: { ios: 'arrow.up.right.square', android: 'open_in_new', web: 'open_in_new' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  up: { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
} satisfies Record<string, Glyph>;

export type IconName = keyof typeof ICONS;

/** For menus that iOS draws. */
export const sfSymbol = (name: IconName) => ICONS[name].ios;

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const theme = useTheme();
  if (name === 'starOn' && Platform.OS !== 'ios') return <Image source={FILLED_STAR} style={{ width: size, height: size }} tintColor={color ?? theme.text} />;
  return <SymbolView name={ICONS[name]} size={size} tintColor={color ?? theme.text} />;
}
