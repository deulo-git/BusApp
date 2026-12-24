import { useLocales } from 'expo-localization';

import { pickLanguage, translations } from './strings';

/** Texts in the device language. Re-renders if the user changes it (Android; iOS restarts the app). */
export function useI18n() {
  const language = pickLanguage(useLocales()[0].languageCode);
  return { language, t: translations[language] };
}
