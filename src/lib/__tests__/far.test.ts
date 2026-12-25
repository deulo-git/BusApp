import { farText } from '../../i18n/far';
import { translations } from '../../i18n/strings';

describe('farText', () => {
  it('adds the walk only when someone would walk it', () => {
    expect(farText(230, 'ca', translations.ca)).toBe('230 m, 4 min a peu');
    expect(farText(5100, 'ca', translations.ca)).toBe('5,1 km');
    expect(farText(5100, 'en', translations.en)).toBe('5.1 km');
  });
});
