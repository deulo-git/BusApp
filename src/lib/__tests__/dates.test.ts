import { dayAndTime, dayAndTimeOf, fullDate, shortDate, weekdayAndDate } from '../../i18n/dates';

describe('dates', () => {
  it('writes the month in words, so day and month cannot be confused', () => {
    expect(fullDate('20270601', 'ca')).toBe('1 Juny 2027');
    expect(fullDate('20270106', 'es')).toBe('6 Enero 2027');
    expect(shortDate('20261224', 'en')).toBe('24 December');
    expect(weekdayAndDate(new Date(2026, 11, 25), 'ca')).toBe('Dv. 25 Desembre');
    expect(dayAndTime('2026-12-24T16:30', 'ca')).toEqual(['24 Desembre 2026', '16:30']);
    expect(dayAndTimeOf(new Date(2026, 0, 6, 9, 5).getTime(), 'ca')).toEqual(['6 Gener 2026', '09:05']);
  });
});
