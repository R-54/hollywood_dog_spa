import { useEffect, useRef } from 'react';
import Button from '@/components/button/Button.tsx';
import ButtonLink from '@/components/button_link/ButtonLink.tsx';
import type { Booking } from '@/features/appointment/hooks/useAppointmentForm.ts';

type Props = {
  booking: Booking;
  onOpenWhatsApp: () => void;
  onReset: () => void;
};

export default function BookingSent({ booking, onOpenWhatsApp, onReset }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The form this panel replaces had focus; move it here so screen readers announce the result.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const details = [
    { term: 'Día', value: booking.dayLabel },
    { term: 'Hora', value: booking.timeLabel },
    { term: 'Perrito', value: booking.dogName },
    { term: 'Teléfono', value: booking.phone },
  ];

  return (
    <div className="rounded-2xl border border-gold/40 bg-surface p-6 sm:p-8">
      <h3 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-gold-deep focus:outline-none">
        ¡Ya casi, {booking.ownerName}!
      </h3>
      <p className="mt-3 leading-relaxed text-muted">
        Abrimos WhatsApp con los datos de tu cita. Envía el mensaje y te confirmaremos el horario en breve.
      </p>

      <dl className="mt-6 grid gap-3 border-y border-line py-5 sm:grid-cols-2">
        {details.map((detail) => (
          <div key={detail.term}>
            <dt className="text-sm text-muted">{detail.term}</dt>
            <dd className="text-[1.0625rem] font-semibold text-ink">{detail.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <ButtonLink
          href={booking.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onOpenWhatsApp}
          className="sm:flex-1"
        >
          Abrir WhatsApp
        </ButtonLink>
        <Button variant="outline" onClick={onReset} className="sm:flex-1">
          Agendar otra cita
        </Button>
      </div>
    </div>
  );
}
