import { pickLanguage, translations } from '../../i18n/strings';

describe('pickLanguage', () => {
  it('follows the device in Spanish and English, and is Catalan otherwise', () => {
    expect(pickLanguage('es')).toBe('es');
    expect(pickLanguage('en')).toBe('en');
    expect(pickLanguage('ca')).toBe('ca');
    expect(pickLanguage('fr')).toBe('ca');
    expect(pickLanguage(null)).toBe('ca');
  });
});

describe('translations', () => {
  it('says in every language that times come from the timetable', () => {
    expect(translations.ca.scheduled).toMatch(/no en temps real/);
    expect(translations.es.scheduled).toMatch(/no en tiempo real/);
    expect(translations.en.scheduled).toMatch(/not live/);
  });

  it('shortens the Catalan preposition before a vowel', () => {
    expect(translations.ca.fromStop('Av. Ramon Folch 9')).toBe("Des d'Av. Ramon Folch 9");
    expect(translations.ca.fromStop('Hospital')).toBe("Des d'Hospital");
    expect(translations.ca.fromStop('Pl. Marquès de Camps')).toBe('Des de Pl. Marquès de Camps');
  });

  it('has no empty texts', () => {
    for (const strings of Object.values(translations)) {
      for (const text of Object.values(strings)) {
        if (typeof text === 'string') expect(text.trim()).not.toBe('');
      }
    }
  });
});
