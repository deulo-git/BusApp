import { Platform, useColorScheme } from 'react-native';

import { useSettings } from '@/lib/settings';

export const Colors = {
  light: {
    text: '#14201B',
    textSecondary: '#5A6761',
    background: '#F7F8F4',
    card: '#FFFFFF',
    border: '#DCE1DA',
    /** Edge of what can be touched or typed in: 3 to 1 against the background. */
    control: '#838E88',
    accent: '#0B5D41',
    onAccent: '#FFFFFF',
    tint: '#E2ECE4',
    notice: '#FFF1CC',
    noticeText: '#4D3900',
    warning: '#9A6400',
    /** The time of a bus about to come. */
    soon: '#C62828',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
  },
  dark: {
    text: '#ECEEE9',
    textSecondary: '#9AA59F',
    background: '#111513',
    card: '#1A1F1C',
    border: '#2B322E',
    control: '#626D67',
    accent: '#7CC9A8',
    onAccent: '#0C1A14',
    tint: '#1F2C26',
    notice: '#3A3010',
    noticeText: '#F5DFA0',
    warning: '#F2BE4B',
    soon: '#FF6B61',
    danger: '#F2B8B5',
    onDanger: '#3B0A08',
  },
  blue: {
    text: '#0F1C2B',
    textSecondary: '#50617A',
    background: '#F1F6FC',
    card: '#FFFFFF',
    border: '#D3DEEC',
    control: '#7789A1',
    accent: '#1557A6',
    onAccent: '#FFFFFF',
    tint: '#DAE7F7',
    notice: '#FFF1CC',
    noticeText: '#4D3900',
    warning: '#9A6400',
    soon: '#C62828',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
  },
  purple: {
    text: '#211730',
    textSecondary: '#665A78',
    background: '#F8F4FC',
    card: '#FFFFFF',
    border: '#E1D8EC',
    control: '#8C7FA0',
    accent: '#6A3DA8',
    onAccent: '#FFFFFF',
    tint: '#EADFF7',
    notice: '#FFF1CC',
    noticeText: '#4D3900',
    warning: '#9A6400',
    soon: '#C62828',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
  },
} as const;

export type Theme = (typeof Colors)[keyof typeof Colors];

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/** Sizes chosen to stay readable with large system text. */
export const Type = { title: 24, heading: 20, body: 17, small: 14, wait: 28 } as const;

/** One family per weight: Android ignores fontWeight on custom fonts. */
export const Fonts = {
  regular: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
  semibold: 'IBMPlexSans_600SemiBold',
  /** Like a terminal, with what the system has. */
  mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
} as const;

/** Wide screens (tablets) keep lines readable. */
export const MAX_WIDTH = 720;

/** From this width on, times are bigger: a tablet is read from further away. */
export const TABLET_WIDTH = 768;

/** The one chosen in the settings, or the one of the device. */
export function useThemeName(): keyof typeof Colors {
  const { theme } = useSettings().settings;
  const device = useColorScheme() === 'dark' ? 'dark' : 'light';
  return theme === 'auto' ? device : theme;
}

export function useTheme(): Theme {
  return Colors[useThemeName()];
}
