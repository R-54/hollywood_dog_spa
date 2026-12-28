import { describe, expect, it } from 'vitest';
import type { AppointmentRequest } from '@/api/appointmentsProtocol.ts';
import { saveAppointmentRequest } from './appointmentRequests.ts';
import type { AppointmentStore, NewAppointmentRow } from './appointmentStore.ts';

/** Tuesday 22 December 2026, 9:00 in Mexico City. */
const TEST_NOW = new Date('2026-12-22T15:00:00Z');

const KEY = '0b5c9f3e-4a1d-4c2e-9f7a-1d2e3f4a5b6c';
const OTHER_KEY = '7d8e9f0a-1b2c-4d3e-8f4a-5b6c7d8e9f0a';

const REQUEST: AppointmentRequest = {
  date: '2026-12-28',
  time: '10:00',
  dogName: 'Toby',
  ownerName: 'Carlos Gómez',
  phone: '55 1234 5678',
  serviceId: 'banos',
  source: 'form',
};

/**
 * An in-memory store with the table's two unique indexes: the idempotency key, and the same booking
 * (day, time, phone, dog's name in any case). Like Postgres, an insert that breaks either adds nothing.
 */
function memoryStore() {
  const rows: (NewAppointmentRow & { id: string })[] = [];
  const sameBooking = (a: Pick<NewAppointmentRow, 'date' | 'time' | 'phone' | 'dogName'>, b: typeof a) =>
    a.date === b.date && a.time === b.time && a.phone === b.phone && a.dogName.toLowerCase() === b.dogName.toLowerCase();
  const toStored = (row: (typeof rows)[number] | undefined) => (row ? { id: row.id, requestHash: row.requestHash } : null);

  const store: AppointmentStore = {
    findByKey: async (key) => toStored(rows.find((row) => row.idempotencyKey === key)),
    insertIfAbsent: async (row) => {
      if (rows.some((existing) => existing.idempotencyKey === row.idempotencyKey || sameBooking(existing, row))) return null;
      const id = String(rows.length + 1);
      rows.push({ ...row, id });
      return id;
    },
    findSameBooking: async (row) => toStored(rows.find((existing) => sameBooking(existing, row))),
  };
  return { store, rows };
}

const save = (store: AppointmentStore, key: string, request: AppointmentRequest = REQUEST) =>
  saveAppointmentRequest(key, request, { store, now: () => TEST_NOW });

describe('saveAppointmentRequest', () => {
  it('stores a new request with its phone reduced to digits', async () => {
    const { store, rows } = memoryStore();
    expect(await save(store, KEY)).toEqual({ kind: 'saved', id: '1', outcome: 'created' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ idempotencyKey: KEY, phone: '5512345678', date: '2026-12-28', time: '10:00', serviceId: 'banos' });
  });

  it('answers a retry with the same key from the stored row, adding nothing', async () => {
    const { store, rows } = memoryStore();
    await save(store, KEY);
    expect(await save(store, KEY)).toEqual({ kind: 'saved', id: '1', outcome: 'replayed' });
    expect(rows).toHaveLength(1);
  });

  it('replays a stored key without checking the schedule again', async () => {
    const { store } = memoryStore();
    await save(store, KEY);
    // A retry after the slot has passed still gets the first answer.
    const later = await saveAppointmentRequest(KEY, REQUEST, { store, now: () => new Date('2027-01-05T15:00:00Z') });
    expect(later).toEqual({ kind: 'saved', id: '1', outcome: 'replayed' });
  });

  it('refuses a key reused for a different request', async () => {
    const { store, rows } = memoryStore();
    await save(store, KEY);
    expect(await save(store, KEY, { ...REQUEST, time: '11:00' })).toEqual({ kind: 'key_reused' });
    expect(rows).toHaveLength(1);
  });

  it('treats the same booking under a new key as a duplicate', async () => {
    const { store, rows } = memoryStore();
    await save(store, KEY);
    const again = await save(store, OTHER_KEY, { ...REQUEST, dogName: 'TOBY', phone: '(55) 1234-5678' });
    expect(again).toEqual({ kind: 'saved', id: '1', outcome: 'duplicate' });
    expect(rows).toHaveLength(1);
  });

  it('stores a second dog at the same time as its own request', async () => {
    const { store, rows } = memoryStore();
    await save(store, KEY);
    expect(await save(store, OTHER_KEY, { ...REQUEST, dogName: 'Luna' })).toMatchObject({ outcome: 'created' });
    expect(rows).toHaveLength(2);
  });

  it('records one row when two tries with one key arrive together', async () => {
    const { store, rows } = memoryStore();
    const results = await Promise.all([save(store, KEY), save(store, KEY)]);
    expect(results.map((result) => result.kind === 'saved' && result.outcome).sort()).toEqual(['created', 'replayed']);
    expect(rows).toHaveLength(1);
  });

  it.each([
    ['a holiday', { date: '2026-12-25' }, /Navidad/],
    ['a past date', { date: '2026-12-21' }, /ya pasó/],
    ['a time outside the hours', { time: '20:00' }, /no es un horario disponible/],
  ])('refuses %s without storing it', async (_case, override, message) => {
    const { store, rows } = memoryStore();
    const result = await save(store, KEY, { ...REQUEST, ...override });
    expect(result).toEqual({ kind: 'invalid_slot', message: expect.stringMatching(message) });
    expect(rows).toHaveLength(0);
  });

  it('lets database errors through for the route to answer 503', async () => {
    const { store } = memoryStore();
    store.insertIfAbsent = async () => {
      throw new Error('connection terminated');
    };
    await expect(save(store, KEY)).rejects.toThrow('connection terminated');
  });
});
