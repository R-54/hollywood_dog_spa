import { describe, expect, it } from 'vitest';
import { getAvailableDays, getSalonNow } from './schedule.ts';

// Tuesday 22 December 2026, 15:30 in Mexico City (UTC−6).
const TUESDAY_AFTERNOON = new Date('2026-12-22T21:30:00Z');

const findDay = (days: ReturnType<typeof getAvailableDays>, value: string) => {
  const day = days.find((candidate) => candidate.value === value);
  if (!day) throw new Error(`${value} is not in the booking window`);
  return day;
};

describe('getSalonNow', () => {
  it('reads the date and time in Mexico City, whatever the machine’s time zone', () => {
    // 03:00 UTC on the 23rd is still 21:00 on the 22nd in Mexico City.
    expect(getSalonNow(new Date('2026-12-23T03:00:00Z'))).toMatchObject({ value: '2026-12-22', minutes: 21 * 60 });
  });
});

describe('getAvailableDays', () => {
  const days = getAvailableDays(TUESDAY_AFTERNOON);

  it('runs from today through the last day of next month', () => {
    expect(days[0]).toMatchObject({ value: '2026-12-22', isToday: true });
    expect(days.at(-1)?.value).toBe('2027-01-31');
    expect(days).toHaveLength(10 + 31);
  });

  it('drops the times of today that have passed', () => {
    expect(findDay(days, '2026-12-22').slots.map((slot) => slot.value)).toEqual(['16:00']);
  });

  it('offers hourly times from 9:00 to 16:00 on weekdays and 10:00 to 15:00 on weekends', () => {
    expect(findDay(days, '2026-12-28').slots.map((slot) => slot.value)).toEqual([
      '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00',
    ]);
    expect(findDay(days, '2026-12-26').slots.map((slot) => slot.value)).toEqual([
      '10:00', '11:00', '12:00', '13:00', '14:00', '15:00',
    ]);
  });

  it('closes holidays and names them', () => {
    expect(findDay(days, '2026-12-25')).toMatchObject({ holiday: 'Navidad', slots: [] });
    expect(findDay(days, '2027-01-01')).toMatchObject({ holiday: 'Año Nuevo', slots: [] });
    expect(findDay(days, '2026-12-24').holiday).toBeNull();
  });

  it('labels days in Spanish', () => {
    expect(findDay(days, '2026-12-28').label).toBe('Lunes, 28 de diciembre');
  });

  it('uses the salon’s date late in the evening', () => {
    const lateDays = getAvailableDays(new Date('2026-12-23T03:00:00Z'));
    expect(lateDays[0]).toMatchObject({ value: '2026-12-22', isToday: true, slots: [] });
  });

  it('crosses the year at the end of December', () => {
    expect(getAvailableDays(new Date('2026-12-31T18:00:00Z')).at(-1)?.value).toBe('2027-01-31');
    expect(getAvailableDays(new Date('2026-11-30T18:00:00Z')).at(-1)?.value).toBe('2026-12-31');
  });
});
