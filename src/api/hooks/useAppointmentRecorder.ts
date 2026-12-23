import { useRef } from 'react';
import { sendAppointmentRequest, type AppointmentRequest } from '@/api/appointments.ts';

/**
 * Records booking requests with the appointments API when the visitor opens WhatsApp. Make one key
 * per booking (`crypto.randomUUID()`) and pass it with every `record` of that booking: a key already
 * recorded, or still being sent, isn't sent again, and one whose tries all failed is sent again on
 * the next `record`, under the same key, so the server still keeps one row.
 *
 * Recording never blocks WhatsApp and shows the visitor nothing: WhatsApp is how the booking reaches
 * the salon, and the server logs what fails.
 */
export function useAppointmentRecorder() {
  const sent = useRef(new Set<string>());

  const record = (idempotencyKey: string, request: AppointmentRequest) => {
    if (sent.current.has(idempotencyKey)) return;
    sent.current.add(idempotencyKey);
    sendAppointmentRequest(idempotencyKey, request).catch(() => {
      sent.current.delete(idempotencyKey);
    });
  };

  return { record };
}
