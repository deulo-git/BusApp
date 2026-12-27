import { dayAndTime, dayAndTimeOf, fullDate, shortDate, weekdayAndDate } from '../../i18n/dates';

describe('dates', () => {
  it('writes the month in words, so day and month cannot be confused', () => {
    expect(fullDate('20270601', 'ca')).toBe('1 de juny de 2027');
    expect(fullDate('20270106', 'es')).toBe('6 de enero de 2027');
    expect(shortDate('20270401', 'ca')).toBe("1 d'abril");
    expect(shortDate('20261224', 'en')).toBe('24 December');
    expect(weekdayAndDate(new Date(2026, 11, 25), 'ca')).toBe('Dv. 25 de desembre');
    expect(dayAndTime('2026-12-24T16:30', 'ca')).toEqual(['24 de desembre de 2026', '16:30']);
    expect(dayAndTimeOf(new Date(2026, 0, 6, 9, 5).getTime(), 'ca')).toEqual(['6 de gener de 2026', '09:05']);
  });
});
