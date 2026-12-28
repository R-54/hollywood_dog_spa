-- create appointment requests
--
-- One row each time a visitor opens WhatsApp with a booking request, from the booking form or the
-- chat. A row is a request, not a confirmed appointment: staff confirm it on WhatsApp, then move
-- its status on.
--
-- Only the server writes here (POST /api/appointments, through @aws-amplifygen3/db-js as the table's
-- owner). Browsers never reach this table: RLS is on, and anon and authenticated get no grant and no
-- policy, so the Data API refuses them.

create table public.appointment_requests (
  id               bigint generated always as identity primary key,
  -- Sent by the browser with each try of one request: a retry finds this row instead of adding one.
  idempotency_key  uuid not null unique,
  -- sha256 of the request's fields, to refuse a key reused for a different request.
  request_hash     text not null,
  appointment_date date not null,
  appointment_time time not null,
  dog_name         text not null check (char_length(dog_name) between 1 and 60),
  owner_name       text not null check (char_length(owner_name) between 1 and 80),
  -- Digits only, so the same number typed two ways is one number.
  phone            text not null check (phone ~ '^[0-9]{10,13}$'),
  service_id       text,
  source           text not null check (source in ('form', 'chat')),
  status           text not null default 'requested' check (status in ('requested', 'confirmed', 'cancelled')),
  created_at       timestamptz not null default now()
);

-- The same booking sent again under a new key (the form filled in twice) is one request too.
create unique index appointment_requests_same_booking_idx
  on public.appointment_requests (appointment_date, appointment_time, phone, lower(dog_name));

-- For staff: the requests of a day, in time order.
create index appointment_requests_date_idx on public.appointment_requests (appointment_date, appointment_time);

alter table public.appointment_requests enable row level security;
revoke all on public.appointment_requests from anon, authenticated;
