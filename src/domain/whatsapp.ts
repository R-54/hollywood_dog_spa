import { BUSINESS } from './business.ts';

export type BookingDetails = {
  dayLabel: string;
  timeLabel: string;
  dogName: string;
  ownerName: string;
  phone: string;
  /** The service's title, when the customer chose one. */
  service?: string;
};

/** The appointment request the customer sends the salon on WhatsApp. */
export function buildBookingMessage(details: BookingDetails) {
  return [
    `Hola, quiero agendar una cita en ${BUSINESS.name}:`,
    ...(details.service ? [`• Servicio: ${details.service}`] : []),
    `• Día: ${details.dayLabel}`,
    `• Hora: ${details.timeLabel}`,
    `• Perrito: ${details.dogName}`,
    `• Dueño: ${details.ownerName}`,
    `• Teléfono: ${details.phone}`,
  ].join('\n');
}

/** A link that opens a WhatsApp chat with the salon, with `text` already written. */
export const buildWhatsAppUrl = (text: string) => `${BUSINESS.whatsapp.href}?text=${encodeURIComponent(text)}`;

/** Digits in a phone number must be within this range: 10 for a Mexican number, more with a country code. */
export const PHONE_DIGITS = { min: 10, max: 13 } as const;

export const isValidPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '').length;
  return digits >= PHONE_DIGITS.min && digits <= PHONE_DIGITS.max;
};
