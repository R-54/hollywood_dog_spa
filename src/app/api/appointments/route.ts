import { z } from 'zod';
import {
  IDEMPOTENCY_KEY_HEADER,
  type AppointmentErrorCode,
  type AppointmentResponse,
} from '@/api/appointmentsProtocol.ts';
import { SERVICE_CATALOG } from '@/domain/business.ts';
import { isValidPhone } from '@/domain/whatsapp.ts';
import { saveAppointmentRequest } from '@/server/appointments/appointmentRequests.ts';
import { postgresAppointmentStore } from '@/server/appointments/appointmentStore.ts';
import { env } from '@/server/env.ts';
import { clientKey, createRateLimiter } from '@/server/http/rateLimit.ts';
import { log } from '@/server/log.ts';

/*
 * `POST /api/appointments` (APPOINTMENTS_ENDPOINT): records a booking request when the visitor opens
 * WhatsApp with it. It limits the rate, validates the key and the body, and maps the outcome of
 * src/server/appointments/ to a status.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_LENGTH = 4 * 1024;
const RATE_LIMIT_PER_MINUTE = 10;

const allowRequest = createRateLimiter(RATE_LIMIT_PER_MINUTE);

const SERVICE_IDS = SERVICE_CATALOG.map((service) => service.id) as [string, ...string[]];

const AppointmentRequestSchema = z.strictObject({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  dogName: z.string().trim().min(1).max(60),
  ownerName: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(25).refine(isValidPhone, 'invalid phone'),
  serviceId: z.enum(SERVICE_IDS).optional(),
  source: z.enum(['form', 'chat']),
});

const fail = (status: number, error: AppointmentErrorCode, extra: Record<string, unknown> = {}) =>
  Response.json({ error, ...extra }, { status, ...(status === 429 ? { headers: { 'retry-after': '60' } } : {}) });

export async function POST(request: Request) {
  if (!allowRequest(clientKey(request.headers, env.TRUST_PROXY_HOPS))) return fail(429, 'rate_limited');

  const key = z.uuid().safeParse(request.headers.get(IDEMPOTENCY_KEY_HEADER));
  if (!key.success) return fail(400, 'invalid_request', { details: { [IDEMPOTENCY_KEY_HEADER]: ['must be a UUID'] } });

  const raw = await request.text();
  if (raw.length > MAX_BODY_LENGTH) return fail(400, 'invalid_request');
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail(400, 'invalid_request');
  }
  const body = AppointmentRequestSchema.safeParse(json);
  if (!body.success) return fail(400, 'invalid_request', { details: z.flattenError(body.error).fieldErrors });

  try {
    const result = await saveAppointmentRequest(key.data, body.data, {
      store: postgresAppointmentStore,
      now: () => new Date(),
    });
    switch (result.kind) {
      case 'saved': {
        // Ids and outcomes only: never the visitor's name or phone.
        log('info', 'appointment request saved', { id: result.id, outcome: result.outcome, source: body.data.source });
        const response: AppointmentResponse = { id: result.id, outcome: result.outcome };
        return Response.json(response, { status: result.outcome === 'created' ? 201 : 200 });
      }
      case 'key_reused':
        log('warn', 'idempotency key reused for a different request');
        return fail(422, 'idempotency_key_reused');
      case 'invalid_slot':
        return fail(422, 'invalid_slot', { message: result.message });
    }
  } catch (error) {
    log('error', 'appointment request failed', { error: error instanceof Error ? error.message : String(error) });
    return fail(503, 'unavailable');
  }
}
