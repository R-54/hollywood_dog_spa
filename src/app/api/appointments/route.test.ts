import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { saveAppointmentRequest as SaveAppointmentRequest } from '@/server/appointments/appointmentRequests.ts';

vi.hoisted(() => {
  // Read when route.ts loads: one trusted proxy, so each test's x-forwarded-for is its own visitor.
  process.env.TRUST_PROXY_HOPS = '1';
});

const saveAppointmentRequest = vi.hoisted(() => vi.fn<typeof SaveAppointmentRequest>());
vi.mock('@/server/appointments/appointmentRequests.ts', () => ({ saveAppointmentRequest }));
// The real store would open a database pool: the request logic is mocked, so it's never called.
vi.mock('@/server/appointments/appointmentStore.ts', () => ({ postgresAppointmentStore: {} }));

const { POST } = await import('./route.ts');

const KEY = '0b5c9f3e-4a1d-4c2e-9f7a-1d2e3f4a5b6c';
const BODY = {
  date: '2026-12-28',
  time: '10:00',
  dogName: 'Toby',
  ownerName: 'Carlos Gómez',
  phone: '55 1234 5678',
  source: 'chat',
};

let visitor = 0;
/** Posts an appointment request from a new visitor, or from `ip`. */
async function post(body: unknown, { key = KEY as string | null, ip = `203.0.113.${++visitor}` } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-forwarded-for': ip };
  if (key !== null) headers['idempotency-key'] = key;
  const response = await POST(
    new Request('http://localhost/api/appointments', {
      method: 'POST',
      headers,
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
  return { status: response.status, json: await response.json() };
}

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  saveAppointmentRequest.mockReset();
  saveAppointmentRequest.mockResolvedValue({ kind: 'saved', id: '7', outcome: 'created' });
});

describe('POST /api/appointments', () => {
  it('stores a request and answers 201', async () => {
    expect(await post(BODY)).toEqual({ status: 201, json: { id: '7', outcome: 'created' } });
    expect(saveAppointmentRequest).toHaveBeenCalledWith(KEY, BODY, expect.anything());
  });

  it.each([
    ['replayed', 200],
    ['duplicate', 200],
  ] as const)('answers %s with %i', async (outcome, status) => {
    saveAppointmentRequest.mockResolvedValue({ kind: 'saved', id: '7', outcome });
    expect(await post(BODY)).toEqual({ status, json: { id: '7', outcome } });
  });

  it('answers 422 when the key was used for a different request', async () => {
    saveAppointmentRequest.mockResolvedValue({ kind: 'key_reused' });
    expect(await post(BODY)).toEqual({ status: 422, json: { error: 'idempotency_key_reused' } });
  });

  it('answers 422 with the reason for a slot that can’t be booked', async () => {
    saveAppointmentRequest.mockResolvedValue({ kind: 'invalid_slot', message: 'Esa fecha ya pasó.' });
    expect(await post(BODY)).toEqual({ status: 422, json: { error: 'invalid_slot', message: 'Esa fecha ya pasó.' } });
  });

  it('answers 503 when the database fails, so the browser retries', async () => {
    saveAppointmentRequest.mockRejectedValue(new Error('connection terminated'));
    expect(await post(BODY)).toEqual({ status: 503, json: { error: 'unavailable' } });
  });

  it.each([
    ['no key', null],
    ['a key that isn’t a UUID', 'click-1'],
  ])('refuses a request with %s', async (_case, key) => {
    const { status, json } = await post(BODY, { key });
    expect(status).toBe(400);
    expect(json.error).toBe('invalid_request');
    expect(saveAppointmentRequest).not.toHaveBeenCalled();
  });

  it.each([
    ['invalid JSON', '{"date":'],
    ['a short phone', { ...BODY, phone: '5512' }],
    ['an unknown service', { ...BODY, serviceId: 'spa-de-gatos' }],
    ['an unknown source', { ...BODY, source: 'email' }],
    ['a malformed date', { ...BODY, date: '28/12/2026' }],
    ['an extra field', { ...BODY, status: 'confirmed' }],
  ])('refuses %s', async (_case, body) => {
    const { status } = await post(body);
    expect(status).toBe(400);
    expect(saveAppointmentRequest).not.toHaveBeenCalled();
  });

  it('limits each visitor to 10 requests a minute', async () => {
    const ip = '198.51.100.7';
    for (let i = 0; i < 10; i += 1) expect((await post(BODY, { ip })).status).toBe(201);
    expect(await post(BODY, { ip })).toEqual({ status: 429, json: { error: 'rate_limited' } });
  });
});
