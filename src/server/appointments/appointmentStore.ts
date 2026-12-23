import 'server-only';
import { getPool } from '@/server/db/pool.ts';

/** A row to add to `appointment_requests` (migrations/…_create_appointment_requests.sql). */
export type NewAppointmentRow = {
  idempotencyKey: string;
  requestHash: string;
  date: string;
  time: string;
  dogName: string;
  ownerName: string;
  /** Digits only. */
  phone: string;
  serviceId: string | null;
  source: 'form' | 'chat';
};

export type StoredAppointment = { id: string; requestHash: string };

/** What the request logic needs from the database. Tests pass a fake. */
export type AppointmentStore = {
  findByKey(idempotencyKey: string): Promise<StoredAppointment | null>;
  /**
   * Adds the row unless one already has its idempotency key or is the same booking (same day, time,
   * phone and dog). Atomic: of two concurrent inserts with one key, exactly one adds a row. Returns
   * the new row's id, or null when nothing was added.
   */
  insertIfAbsent(row: NewAppointmentRow): Promise<string | null>;
  /** The row for the same booking, stored under any key. */
  findSameBooking(row: Pick<NewAppointmentRow, 'date' | 'time' | 'phone' | 'dogName'>): Promise<StoredAppointment | null>;
};

type Row = { id: string; request_hash: string };

const toStored = (row: Row | undefined): StoredAppointment | null =>
  row ? { id: String(row.id), requestHash: row.request_hash } : null;

/** The store on the Amplify backend's Postgres. */
export const postgresAppointmentStore: AppointmentStore = {
  async findByKey(idempotencyKey) {
    const pool = await getPool();
    const result = await pool.query<Row>(
      'select id, request_hash from public.appointment_requests where idempotency_key = $1',
      [idempotencyKey],
    );
    return toStored(result.rows[0]);
  },

  async insertIfAbsent(row) {
    const pool = await getPool();
    // No conflict target: either unique index (the key, or the same booking) makes it a no-op.
    const result = await pool.query<{ id: string }>(
      `insert into public.appointment_requests
         (idempotency_key, request_hash, appointment_date, appointment_time, dog_name, owner_name, phone, service_id, source)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       on conflict do nothing
       returning id`,
      [row.idempotencyKey, row.requestHash, row.date, row.time, row.dogName, row.ownerName, row.phone, row.serviceId, row.source],
    );
    const inserted = result.rows[0];
    return inserted ? String(inserted.id) : null;
  },

  async findSameBooking({ date, time, phone, dogName }) {
    const pool = await getPool();
    const result = await pool.query<Row>(
      `select id, request_hash from public.appointment_requests
       where appointment_date = $1 and appointment_time = $2 and phone = $3 and lower(dog_name) = lower($4)`,
      [date, time, phone, dogName],
    );
    return toStored(result.rows[0]);
  },
};
