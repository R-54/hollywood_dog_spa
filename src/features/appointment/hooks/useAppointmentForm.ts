import { useState, type FormEvent } from 'react';
import type { AppointmentRequest } from '@/api/appointments.ts';
import { useAppointmentRecorder } from '@/api/hooks/useAppointmentRecorder.ts';
import { buildBookingMessage, buildWhatsAppUrl, isValidPhone } from '@/domain/whatsapp.ts';
import { getAvailableDays } from '@/domain/schedule.ts';

type Field = 'day' | 'time' | 'dogName' | 'ownerName' | 'phone';
type Errors = Partial<Record<Field, string>>;

export type Booking = {
  dayLabel: string;
  timeLabel: string;
  dogName: string;
  ownerName: string;
  phone: string;
  whatsappUrl: string;
  /** The idempotency key that records this booking once, however many times WhatsApp is opened. */
  requestId: string;
  request: AppointmentRequest;
};

const readText = (data: FormData, name: string) => String(data.get(name) ?? '').trim();

/**
 * State and validation for the appointment form. A valid submission opens WhatsApp with the
 * appointment details for the client to send, and records the request for the salon; opening
 * WhatsApp again from the confirmation (`openWhatsApp`) records it under the same key.
 */
export function useAppointmentForm() {
  // Keep only the moment the form opened in state and work the days out from it, so the
  // calendar always reflects the current schedule rules.
  const [openedAt] = useState(() => new Date());
  const days = getAvailableDays(openedAt);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [booking, setBooking] = useState<Booking | null>(null);
  const { record } = useAppointmentRecorder();

  const selectedDay = days.find((d) => d.value === day);

  const clearError = (field: Field) => setErrors((prev) => ({ ...prev, [field]: undefined }));

  const selectDay = (value: string) => {
    setDay(value);
    const nextDay = days.find((d) => d.value === value);
    if (!nextDay?.slots.some((slot) => slot.value === time)) setTime('');
    clearError('day');
  };

  const selectTime = (value: string) => {
    setTime(value);
    clearError('time');
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const dogName = readText(data, 'dogName');
    const ownerName = readText(data, 'ownerName');
    const phone = readText(data, 'phone');
    const slot = selectedDay?.slots.find((s) => s.value === time);

    // Keys are added in form order, so the first one is the first invalid field.
    const nextErrors: Errors = {};
    if (!selectedDay) nextErrors.day = 'Selecciona un día.';
    if (!slot) nextErrors.time = 'Selecciona una hora.';
    if (!dogName) nextErrors.dogName = 'Escribe el nombre de tu perrito.';
    if (!ownerName) nextErrors.ownerName = 'Escribe tu nombre.';
    if (!isValidPhone(phone)) nextErrors.phone = 'Escribe un teléfono de al menos 10 dígitos.';

    const firstInvalid = (Object.keys(nextErrors) as Field[])[0];
    if (firstInvalid || !selectedDay || !slot) {
      setErrors(nextErrors);
      const element = firstInvalid ? form.elements.namedItem(firstInvalid) : null;
      const target = element instanceof RadioNodeList ? element[0] : element;
      if (target instanceof HTMLElement) target.focus();
      return;
    }

    const whatsappUrl = buildWhatsAppUrl(
      buildBookingMessage({ dayLabel: selectedDay.label, timeLabel: slot.label, dogName, ownerName, phone }),
    );

    const requestId = crypto.randomUUID();
    const request: AppointmentRequest = { date: selectedDay.value, time: slot.value, dogName, ownerName, phone, source: 'form' };

    // Open WhatsApp first and synchronously, inside the click, or the popup blocker stops it.
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    record(requestId, request);
    setBooking({ dayLabel: selectedDay.label, timeLabel: slot.label, dogName, ownerName, phone, whatsappUrl, requestId, request });
  };

  /** The confirmation's "Abrir WhatsApp" link was clicked: the link opens WhatsApp itself. */
  const openWhatsApp = () => {
    if (booking) record(booking.requestId, booking.request);
  };

  const reset = () => {
    setDay('');
    setTime('');
    setErrors({});
    setBooking(null);
  };

  return { days, day, time, selectedDay, errors, booking, selectDay, selectTime, clearError, submit, openWhatsApp, reset };
}
