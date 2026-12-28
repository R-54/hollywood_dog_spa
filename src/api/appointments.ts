import {
  APPOINTMENTS_ENDPOINT,
  IDEMPOTENCY_KEY_HEADER,
  type AppointmentRequest,
  type AppointmentResponse,
} from './appointmentsProtocol.ts';

export type { AppointmentRequest, AppointmentResponse } from './appointmentsProtocol.ts';

/** Waits before each retry: after the first try fails, then after the second. */
const RETRY_DELAYS_MS = [1_000, 3_000] as const;

/** The appointments API refused the request, or kept failing after the retries. */
export class AppointmentRequestError extends Error {
  readonly status: number | null;

  constructor(status: number | null) {
    super(status === null ? 'Appointment request failed: network error' : `Appointment request failed with status ${status}`);
    this.status = status;
  }
}

/** Worth trying again with the same key: the request may not have arrived, or the server was busy. */
const isRetryable = (status: number | null) => status === null || status === 429 || status >= 500;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Records a booking request with the appointments API, trying up to three times. Every try sends the
 * same `idempotencyKey`, so a try that reached the server but whose answer was lost (a dropped
 * connection, a timeout) and the retry after it record the booking once. `keepalive` lets a try
 * finish while the visitor switches to WhatsApp. Rejects with `AppointmentRequestError`.
 */
export async function sendAppointmentRequest(
  idempotencyKey: string,
  request: AppointmentRequest,
  sleep: (ms: number) => Promise<void> = wait,
): Promise<AppointmentResponse> {
  const body = JSON.stringify(request);

  for (let attempt = 0; ; attempt += 1) {
    let status: number | null = null;
    try {
      const response = await fetch(APPOINTMENTS_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json', [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
        body,
        keepalive: true,
      });
      if (response.ok) return (await response.json()) as AppointmentResponse;
      status = response.status;
    } catch {
      // A network error: the request may or may not have reached the server.
    }

    const delay = RETRY_DELAYS_MS[attempt];
    if (delay === undefined || !isRetryable(status)) throw new AppointmentRequestError(status);
    // A little jitter, so many visitors' retries after one outage don't arrive together.
    await sleep(delay + Math.floor(Math.random() * 250));
  }
}
