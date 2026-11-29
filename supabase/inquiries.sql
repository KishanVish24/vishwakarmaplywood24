-- Vishwakarma Carpenter & Plywood - Inquiry Form Table (Supabase PostgreSQL)
-- Run this SQL in your Supabase Dashboard > SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  ref_code text unique not null,
  full_name text not null,
  phone text not null,
  email text,
  city_area text,
  inquiry_type text not null default 'General Quote',
  requirements text not null,
  shortlisted_items jsonb not null default '[]'::jsonb,
  estimated_total_inr integer not null default 0,
  status text not null default 'New',
  created_at timestamptz not null default now()
);

create index if not exists idx_inquiries_created_at
  on public.inquiries (created_at desc);

create index if not exists idx_inquiries_status
  on public.inquiries (status);

-- Row Level Security (RLS)
alter table public.inquiries enable row level security;

grant usage on schema public to anon, authenticated;
grant insert on table public.inquiries to anon, authenticated;

-- Allow website visitors to submit inquiries (without exposing other customers' rows)
drop policy if exists "Allow public inquiry inserts" on public.inquiries;
create policy "Allow public inquiry inserts" on public.inquiries
  for insert to anon, authenticated
  with check (true);
