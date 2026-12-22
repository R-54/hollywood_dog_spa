import { describe, expect, it } from 'vitest';
import { easterSunday, getHoliday, HOLIDAY_RULES } from './holidays.ts';

describe('getHoliday', () => {
  it.each([
    ['2026-01-01', 'Año Nuevo'],
    ['2026-02-02', 'Día de la Constitución'], // first Monday of February
    ['2027-02-01', 'Día de la Constitución'],
    ['2026-03-16', 'Natalicio de Benito Juárez'], // third Monday of March
    ['2026-04-02', 'Jueves Santo'],
    ['2026-04-03', 'Viernes Santo'],
    ['2026-05-01', 'Día del Trabajo'],
    ['2026-09-16', 'Día de la Independencia'],
    ['2026-11-02', 'Día de Muertos'],
    ['2026-11-16', 'Día de la Revolución'], // third Monday of November
    ['2026-12-12', 'Día de la Virgen de Guadalupe'],
    ['2026-12-25', 'Navidad'],
    ['2030-10-01', 'Transmisión del Poder Ejecutivo'],
  ])('closes %s for %s', (date, name) => {
    expect(getHoliday(date)).toBe(name);
  });

  it.each(['2026-02-01', '2026-02-09', '2026-03-09', '2026-10-01', '2026-12-24', '2026-06-15'])(
    'leaves %s open',
    (date) => {
      expect(getHoliday(date)).toBeNull();
    },
  );

  it('returns null for text that is not a date', () => {
    expect(getHoliday('2026-02-30')).toBeNull();
    expect(getHoliday('mañana')).toBeNull();
  });

  it('applies the extra closed and open dates', () => {
    const source = {
      rules: HOLIDAY_RULES,
      extraClosed: [{ date: '2026-08-10', name: 'Vacaciones' }],
      extraOpen: ['2026-12-12'],
    };
    expect(getHoliday('2026-08-10', source)).toBe('Vacaciones');
    expect(getHoliday('2026-12-12', source)).toBeNull();
    expect(getHoliday('2026-12-25', source)).toBe('Navidad');
  });
});

describe('easterSunday', () => {
  it.each([
    [2024, 3, 31],
    [2025, 4, 20],
    [2026, 4, 5],
    [2027, 3, 28],
    [2038, 4, 25],
  ])('%i is on %i/%i', (year, month, day) => {
    expect(easterSunday(year)).toEqual({ year, month, day });
  });
});
