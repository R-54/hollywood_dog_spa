import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppointmentRequestError, sendAppointmentRequest, type AppointmentRequest } from './appointments.ts';

const KEY = '0b5c9f3e-4a1d-4c2e-9f7a-1d2e3f4a5b6c';
const REQUEST: AppointmentRequest = {
  date: '2026-12-28',
  time: '10:00',
  dogName: 'Toby',
  ownerName: 'Carlos Gómez',
  phone: '5512345678',
  source: 'form',
};

const fetchMock = vi.fn<typeof fetch>();
const noWait = vi.fn<(ms: number) => Promise<void>>(async () => {});

const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
const keysSent = () => fetchMock.mock.calls.map(([, init]) => new Headers(init?.headers).get('idempotency-key'));

beforeEach(() => {
  fetchMock.mockReset();
  noWait.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sendAppointmentRequest', () => {
  it('posts the request with its idempotency key, kept alive while WhatsApp opens', async () => {
    fetchMock.mockResolvedValue(reply(201, { id: '1', outcome: 'created' }));
    expect(await sendAppointmentRequest(KEY, REQUEST, noWait)).toEqual({ id: '1', outcome: 'created' });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/appointments');
    expect(init).toMatchObject({ method: 'POST', keepalive: true, body: JSON.stringify(REQUEST) });
    expect(keysSent()).toEqual([KEY]);
  });

  it('retries a lost request and a busy server with the same key', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(reply(503, { error: 'unavailable' }))
      .mockResolvedValueOnce(reply(200, { id: '1', outcome: 'replayed' }));

    expect(await sendAppointmentRequest(KEY, REQUEST, noWait)).toEqual({ id: '1', outcome: 'replayed' });
    expect(keysSent()).toEqual([KEY, KEY, KEY]);
    expect(noWait).toHaveBeenCalledTimes(2);
  });

  it('gives up after three tries', async () => {
    fetchMock.mockResolvedValue(reply(503));
    await expect(sendAppointmentRequest(KEY, REQUEST, noWait)).rejects.toEqual(new AppointmentRequestError(503));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it.each([400, 422])('doesn’t retry a %i: the same request would be refused again', async (status) => {
    fetchMock.mockResolvedValue(reply(status, { error: 'invalid_request' }));
    await expect(sendAppointmentRequest(KEY, REQUEST, noWait)).rejects.toMatchObject({ status });
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
