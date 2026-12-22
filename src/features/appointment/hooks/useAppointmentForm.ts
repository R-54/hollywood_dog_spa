import { useState, type FormEvent } from 'react';
import { buildBookingMessage, buildWhatsAppUrl, isValidPhone } from '../../../../shared/whatsapp.ts';
import { getAvailableDays } from '../schedule.ts';

type Field = 'day' | 'time' | 'dogName' | 'ownerName' | 'phone';
type Errors = Partial<Record<Field, string>>;

export type Booking = {
  dayLabel: string;
  timeLabel: string;
  dogName: string;
  ownerName: string;
  phone: string;
  whatsappUrl: string;
};

const readText = (data: FormData, name: string) => String(data.get(name) ?? '').trim();

/**
 * State and validation for the appointment form. There is no booking backend yet, so a
 * valid submission opens WhatsApp with the appointment details for the client to send.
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

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setBooking({ dayLabel: selectedDay.label, timeLabel: slot.label, dogName, ownerName, phone, whatsappUrl });
  };

  const reset = () => {
    setDay('');
    setTime('');
    setErrors({});
    setBooking(null);
  };

  return { days, day, time, selectedDay, errors, booking, selectDay, selectTime, clearError, submit, reset };
}
