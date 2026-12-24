import { useColorScheme } from 'react-native';

export const Colors = {
  light: {
    text: '#111418',
    textSecondary: '#5B636E',
    background: '#FFFFFF',
    card: '#F3F4F6',
    border: '#E3E6EA',
    accent: '#C8102E',
    notice: '#FFF4D6',
    noticeText: '#5C4400',
  },
  dark: {
    text: '#F5F6F7',
    textSecondary: '#A9B0B8',
    background: '#0D0F12',
    card: '#1A1D21',
    border: '#2A2E33',
    accent: '#FF4D5E',
    notice: '#3A3010',
    noticeText: '#F5DFA0',
  },
} as const;

export type Theme = (typeof Colors)['light'] | (typeof Colors)['dark'];

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/** Sizes chosen to stay readable with large system text. */
export const Type = { title: 28, heading: 20, body: 17, small: 14, wait: 22 } as const;

export function useTheme(): Theme {
  return Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
