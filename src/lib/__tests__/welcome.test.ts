import { welcomePhrase, welcomePhrases } from '@/i18n/welcome';

describe.each(['ca', 'es', 'en'] as const)('welcome phrases in %s', (language) => {
  const phrases = welcomePhrases(language);

  it('has more than 500, all different', () => {
    expect(phrases.length).toBeGreaterThanOrEqual(500);
    expect(new Set(phrases).size).toBe(phrases.length);
  });

  it('are whole, short questions', () => {
    for (const phrase of phrases) {
      expect(phrase).toMatch(language === 'es' ? /^¿[^{}]+\?$/ : /^[A-Z][^{}]+\?$/);
      expect(phrase.length).toBeLessThanOrEqual(55);
    }
  });

  it('draws any of them', () => {
    expect(welcomePhrase(language, 0)).toBe(phrases[0]);
    expect(welcomePhrase(language, 0.9999)).toBe(phrases[phrases.length - 1]);
  });
});
