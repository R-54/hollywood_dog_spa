'use client';

import ArrowIcon from '@/components/arrow_icon/ArrowIcon.tsx';
import Button from '@/components/button/Button.tsx';
import { BUSINESS } from '@/domain/business.ts';
import { SECTION_IDS } from '@/utils/constants.ts';
import BookingSent from './components/booking_sent/BookingSent.tsx';
import DayPicker from './components/day_picker/DayPicker.tsx';
import TextField from './components/text_field/TextField.tsx';
import TimePicker from './components/time_picker/TimePicker.tsx';
import { useAppointmentForm } from './hooks/useAppointmentForm.ts';

export default function Appointment() {
  const { days, day, time, selectedDay, errors, booking, selectDay, selectTime, clearError, submit, openWhatsApp, reset } =
    useAppointmentForm();

  return (
    <section
      id={SECTION_IDS.appointment}
      aria-labelledby="appointment-title"
      className="border-t border-line bg-cream py-14 md:py-20"
    >
      <div className="container-page grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <header>
          <h2 id="appointment-title" className="font-display text-[clamp(1.875rem,5vw,2.75rem)] tracking-tight text-gold-deep">
            Agendar Cita
          </h2>
          <p className="mt-2 max-w-md text-[clamp(1rem,2.4vw,1.125rem)] text-muted">
            Elige el día y la hora que prefieras y te confirmamos por WhatsApp.
          </p>

          <dl className="mt-8 hidden max-w-xs flex-col gap-2 border-t border-line pt-6 text-[0.9375rem] text-muted lg:flex">
            {BUSINESS.hours.map((entry) => (
              <div key={entry.days} className="flex justify-between gap-4">
                <dt>{entry.days}</dt>
                <dd className="text-ink">{entry.time}</dd>
              </div>
            ))}
          </dl>
        </header>

        {booking ? (
          <BookingSent booking={booking} onOpenWhatsApp={openWhatsApp} onReset={reset} />
        ) : (
          <form className="flex flex-col gap-7" onSubmit={submit} noValidate>
            <DayPicker days={days} value={day} onChange={selectDay} error={errors.day} />
            <TimePicker slots={selectedDay?.slots} value={time} onChange={selectTime} error={errors.time} />

            <TextField
              label="3. Nombre de tu perrito o perrita"
              name="dogName"
              placeholder="Ej. Toby"
              autoComplete="off"
              maxLength={60}
              error={errors.dogName}
              onChange={() => clearError('dogName')}
            />
            <div className="grid gap-7 sm:grid-cols-2 sm:gap-5">
              <TextField
                label="4. Tu nombre"
                name="ownerName"
                placeholder="Ej. Carlos Gómez"
                autoComplete="name"
                maxLength={80}
                error={errors.ownerName}
                onChange={() => clearError('ownerName')}
              />
              <TextField
                label="5. Teléfono"
                name="phone"
                type="tel"
                inputMode="tel"
                placeholder="Ej. 55 1234 5678"
                autoComplete="tel"
                maxLength={20}
                error={errors.phone}
                onChange={() => clearError('phone')}
              />
            </div>

            <div>
              <Button type="submit" className="w-full">
                Confirmar Cita
                <ArrowIcon />
              </Button>
              <p className="mt-3 text-center text-sm text-muted">
                Se abrirá WhatsApp con los datos de tu cita para que nos los envíes.
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
