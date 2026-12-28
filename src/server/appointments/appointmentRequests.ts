import 'server-only';
import { createHash } from 'node:crypto';
import type { AppointmentOutcome, AppointmentRequest } from '@/api/appointmentsProtocol.ts';
import { BookingSlotError, findBookableSlot } from '@/domain/booking.ts';
import type { AppointmentStore, NewAppointmentRow, StoredAppointment } from './appointmentStore.ts';

export type SaveResult =
  | { kind: 'saved'; id: string; outcome: AppointmentOutcome }
  /** The key was stored before for a different request. */
  | { kind: 'key_reused' }
  /** The day or time can't be booked; `message` (Spanish) says why. */
  | { kind: 'invalid_slot'; message: string };

type Deps = { store: AppointmentStore; now: () => Date };

/** The stored row for a validated request: names trimmed, the phone reduced to its digits. */
function toRow(idempotencyKey: string, request: AppointmentRequest): NewAppointmentRow {
  const fields = {
    date: request.date,
    time: request.time,
    dogName: request.dogName.trim(),
    ownerName: request.ownerName.trim(),
    phone: request.phone.replace(/\D/g, ''),
    serviceId: request.serviceId ?? null,
    source: request.source,
  };
  // A fixed field order, so the same request always hashes the same.
  const requestHash = createHash('sha256')
    .update(JSON.stringify([fields.date, fields.time, fields.dogName, fields.ownerName, fields.phone, fields.serviceId, fields.source]))
    .digest('hex');
  return { idempotencyKey, requestHash, ...fields };
}

/** A key seen before: the same request gets the same answer, a different one is refused. */
const replay = (stored: StoredAppointment, row: NewAppointmentRow): SaveResult =>
  stored.requestHash === row.requestHash ? { kind: 'saved', id: stored.id, outcome: 'replayed' } : { kind: 'key_reused' };

/**
 * Records a booking request once per idempotency key. A key already stored is answered from its row
 * without checking the schedule again, so a retry gets the first answer even after the slot has
 * passed. A new key is checked against the schedule, then inserted; the insert itself settles a race
 * between two tries with one key, and a booking already stored under another key isn't added twice.
 * Database errors propagate: the caller answers 503 and the browser retries with the same key.
 */
export async function saveAppointmentRequest(
  idempotencyKey: string,
  request: AppointmentRequest,
  { store, now }: Deps,
): Promise<SaveResult> {
  const row = toRow(idempotencyKey, request);

  const seen = await store.findByKey(idempotencyKey);
  if (seen) return replay(seen, row);

  try {
    findBookableSlot(row.date, row.time, now());
  } catch (error) {
    if (error instanceof BookingSlotError) return { kind: 'invalid_slot', message: error.message };
    throw error;
  }

  const id = await store.insertIfAbsent(row);
  if (id) return { kind: 'saved', id, outcome: 'created' };

  // Nothing was added: another try with this key got there first, or this booking is already stored.
  const raced = await store.findByKey(idempotencyKey);
  if (raced) return replay(raced, row);
  const same = await store.findSameBooking(row);
  if (same) return { kind: 'saved', id: same.id, outcome: 'duplicate' };
  throw new Error('The appointment insert conflicted, but no conflicting row was found.');
}
