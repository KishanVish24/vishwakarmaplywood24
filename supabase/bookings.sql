-- Vishwakarma Carpenter & Plywood - Bookings Table (Supabase PostgreSQL)
-- Run this SQL in your Supabase Dashboard > SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref_code text unique not null,
  customer_name text not null,
  phone text not null,
  customer_email text,
  locality text not null,
  service_type text not null,
  preferred_craftsman_id text not null,
  preferred_craftsman_name text not null,
  preferred_date date not null,
  time_slot text not null,
  project_notes text not null default '',
  inquiry_items jsonb not null default '[]'::jsonb,
  attached_concept_url text,
  status text not null default 'Confirmed',
  notification_status text not null default 'pending',
  notification_channels jsonb not null default '[]'::jsonb,
  notification_sent_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.bookings add column if not exists customer_email text;
alter table public.bookings add column if not exists notification_status text not null default 'pending';
alter table public.bookings add column if not exists notification_channels jsonb not null default '[]'::jsonb;
alter table public.bookings add column if not exists notification_sent_at timestamptz;

create index if not exists idx_bookings_created_at
  on public.bookings (created_at desc);

alter table public.bookings enable row level security;

grant usage on schema public to anon, authenticated;
grant insert on table public.bookings to anon, authenticated;

drop policy if exists "Allow public booking inserts" on public.bookings;
create policy "Allow public booking inserts" on public.bookings
  for insert to anon, authenticated
  with check (true);

create or replace function public.lookup_booking(p_ref_code text, p_phone text)
returns setof public.bookings
language sql
security definer
set search_path = public
as $$
  select *
  from public.bookings
  where upper(ref_code) = upper(trim(p_ref_code))
    and (
      phone = regexp_replace(p_phone, '\D', '', 'g')
      or right(phone, 10) = right(regexp_replace(p_phone, '\D', '', 'g'), 10)
    )
  limit 1;
$$;

grant execute on function public.lookup_booking(text, text) to anon, authenticated;

create or replace function public.get_booking_count()
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer from public.bookings;
$$;

grant execute on function public.get_booking_count() to anon, authenticated;
