import { useLocales } from 'expo-localization';

import { useSettings } from '@/lib/settings';

import { pickLanguage, translations } from './strings';

/** Texts in the language chosen in the settings or, without one, in the device's. */
export function useI18n() {
  const { language: chosen } = useSettings().settings;
  const device = pickLanguage(useLocales()[0].languageCode);
  const language = chosen === 'auto' ? device : chosen;
  return { language, t: translations[language] };
}
