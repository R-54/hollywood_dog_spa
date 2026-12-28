/**
 * The contract between the page and the appointments API (src/app/api/appointments/): when a
 * visitor opens WhatsApp with a booking, from the form or the chat, the page sends the request to
 * `POST /api/appointments` so the salon keeps a record of it.
 *
 * Each request carries an `Idempotency-Key` header: a UUID made once per booking and sent again with
 * every try of it (a retry after a network error, a second click on the WhatsApp button). The server
 * stores the first and answers the others with the same result, so a booking is recorded once.
 */

export const APPOINTMENTS_ENDPOINT = '/api/appointments';

export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';

/** The booking, with the values the schedule uses (not the labels shown to the visitor). */
export type AppointmentRequest = {
  /** "YYYY-MM-DD", a day at the salon. */
  date: string;
  /** "HH:mm", 24-hour clock, one of the day's start times. */
  time: string;
  dogName: string;
  ownerName: string;
  phone: string;
  /** The id of a service in `SERVICE_CATALOG`, when the visitor chose one. */
  serviceId?: string;
  /** Where the visitor booked. */
  source: 'form' | 'chat';
};

/**
 * - `created` (201): stored now.
 * - `replayed` (200): this key was already stored, for the same request.
 * - `duplicate` (200): the same booking was already stored under another key.
 */
export type AppointmentOutcome = 'created' | 'replayed' | 'duplicate';

export type AppointmentResponse = { id: string; outcome: AppointmentOutcome };

/**
 * The refusals, in the `error` field of the JSON body:
 * - 400 `invalid_request`: a missing or malformed key, or a body that fails validation.
 * - 422 `idempotency_key_reused`: the key was already used for a different request.
 * - 422 `invalid_slot`: the day or time can't be booked; `message` says why, in Spanish.
 * - 429 `rate_limited`, 503 `unavailable`: try again later, with the same key.
 */
export type AppointmentErrorCode = 'invalid_request' | 'idempotency_key_reused' | 'invalid_slot' | 'rate_limited' | 'unavailable';
