-- Vishwakarma Carpenter & Plywood - Supabase PostgreSQL Schema
-- Run this script once in your Supabase SQL Editor (Project: KishanVish24's Project)

create extension if not exists pgcrypto;

-- 1. Products Catalog Table
create table if not exists public.products (
  id text primary key,
  category text not null check (category in ('plywood', 'doors-veneers', 'kitchens', 'furniture')),
  name_en text not null,
  name_hi text not null,
  grade_en text not null,
  grade_hi text not null,
  dimensions text not null,
  price_label_en text not null,
  price_label_hi text not null,
  unit_price_inr integer not null,
  unit_label_en text not null,
  unit_label_hi text not null,
  warranty_en text not null,
  warranty_hi text not null,
  description_en text not null,
  description_hi text not null,
  features_en jsonb not null default '[]'::jsonb,
  features_hi jsonb not null default '[]'::jsonb,
  image text not null,
  availability_en text not null,
  availability_hi text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Master Carpenters & Helper Team Table
create table if not exists public.craftsmen (
  id text primary key,
  name text not null,
  role_en text not null,
  role_hi text not null,
  specialty_en text not null,
  specialty_hi text not null,
  experience_years integer not null,
  completed_projects integer not null,
  location_en text not null,
  location_hi text not null,
  bio_en text not null,
  bio_hi text not null,
  skills_en jsonb not null default '[]'::jsonb,
  skills_hi jsonb not null default '[]'::jsonb,
  featured_work_image text not null,
  avatar_image text not null,
  available_next_slot_en text not null,
  available_next_slot_hi text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Completed Site Work Showcase Table
create table if not exists public.projects (
  id text primary key,
  category text not null check (category in ('kitchen', 'wardrobe', 'shelving', 'doors-windows', 'bed')),
  title_en text not null,
  title_hi text not null,
  location_en text not null,
  location_hi text not null,
  craftsman_name text not null,
  materials_used_en text not null,
  materials_used_hi text not null,
  duration_days integer not null,
  description_en text not null,
  description_hi text not null,
  image text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Direct Client Site-Visit Bookings Table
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

-- Safe migration if bookings table already existed before this update
alter table public.bookings add column if not exists customer_email text;
alter table public.bookings add column if not exists notification_status text not null default 'pending';
alter table public.bookings add column if not exists notification_channels jsonb not null default '[]'::jsonb;
alter table public.bookings add column if not exists notification_sent_at timestamptz;

-- Row Level Security (RLS)
alter table public.products enable row level security;
alter table public.craftsmen enable row level security;
alter table public.projects enable row level security;
alter table public.bookings enable row level security;

-- Table-level grants required alongside RLS for Supabase API access
grant usage on schema public to anon, authenticated;
grant select on table public.products, public.craftsmen, public.projects to anon, authenticated;
grant insert on table public.bookings to anon, authenticated;

-- Public read access for catalog, team, and work showcase
drop policy if exists "Public read products" on public.products;
create policy "Public read products" on public.products
  for select to anon, authenticated using (true);

drop policy if exists "Public read craftsmen" on public.craftsmen;
create policy "Public read craftsmen" on public.craftsmen
  for select to anon, authenticated using (true);

drop policy if exists "Public read projects" on public.projects;
create policy "Public read projects" on public.projects
  for select to anon, authenticated using (true);

-- Bookings: allow inserting new requests, block unauthenticated full-table reads
drop policy if exists "Allow public booking inserts" on public.bookings;
create policy "Allow public booking inserts" on public.bookings
  for insert to anon, authenticated with check (true);

-- 5. General Inquiry / Quote Form Submissions Table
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

alter table public.inquiries enable row level security;

grant insert on table public.inquiries to anon, authenticated;

drop policy if exists "Allow public inquiry inserts" on public.inquiries;
create policy "Allow public inquiry inserts" on public.inquiries
  for insert to anon, authenticated with check (true);

-- Secure RPC: verify booking status only when both ref_code and phone match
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

-- Secure RPC: aggregate count without exposing customer phone numbers
create or replace function public.get_booking_count()
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer from public.bookings;
$$;

grant execute on function public.get_booking_count() to anon, authenticated;

-- Seed Craftsmen & Helper Team
insert into public.craftsmen (
  id, name, role_en, role_hi, specialty_en, specialty_hi,
  experience_years, completed_projects, location_en, location_hi,
  bio_en, bio_hi, skills_en, skills_hi,
  featured_work_image, avatar_image, available_next_slot_en, available_next_slot_hi, sort_order
) values
(
  'rajesh-vishwakarma',
  'Rajesh Vishwakarma',
  'Senior Master Carpenter',
  'वरिष्ठ मास्टर कारपेंटर',
  'Modular Kitchens & Architectural Woodwork',
  'मॉड्यूलर किचन और संपूर्ण वुडवर्क',
  22, 210,
  'Saghunaha, Babatpur · Varanasi',
  'सघुनहा, बबतपुर · वाराणसी',
  'Leads kitchen layout engineering, waterproof BWP carcass joinery, and hardware calibration across Varanasi and airport road residences.',
  'वाराणसी और एयरपोर्ट रोड क्षेत्र में मॉड्यूलर किचन लेआउट, वाटरप्रूफ प्लाई जॉइनरी और हार्डवेयर फिटिंग का नेतृत्व करते हैं।',
  '["Modular Kitchens", "Hydraulic Hardware", "Plywood Grading"]'::jsonb,
  '["मॉड्यूलर किचन", "हाइड्रोलिक हार्डवेयर", "प्लाईवुड चयन"]'::jsonb,
  '/assets/aistudio/image_4_68df105f.jpeg',
  '/assets/aistudio/image_4_68df105f.jpeg',
  'Available Tomorrow · 10:00 AM',
  'कल उपलब्ध · सुबह 10:00 बजे',
  1
),
(
  'ajay-kumar',
  'Ajay Kumar',
  'Business Owner & Master Woodwork Specialist',
  'व्यवसाय के मालिक और मुख्य कारीगर',
  'Floor-to-Ceiling Wardrobes & Beds',
  'फुल-हाइट अलमारी और स्टोरेज बेड',
  14, 145,
  'Babatpur & Shivpur · Varanasi',
  'बबतपुर और शिवपुर · वाराणसी',
  'Owner of Vishwakarma Carpenter & Plywood; specialist in zero-bubble marble & veneer laminate pressing, precision hand-planing, and full-height bedroom storage systems.',
  'विश्वकर्मा कारपेंटर और प्लाईवुड के मालिक; बिना बुलबुले के मार्बल व वेनियर लैमिनेट प्रेसिंग, सटीक रंदा फिनिशिंग और फुल-हाइट अलमारी निर्माण के विशेषज्ञ।',
  '["Business Owner", "Marble Laminate", "Wardrobe & Beds"]'::jsonb,
  '["बिज़नेस ओनर", "मार्बल लैमिनेट", "अलमारी और बेड"]'::jsonb,
  '/assets/aistudio/image_0_acb7b1d2.jpeg',
  '/assets/aistudio/image_0_acb7b1d2.jpeg',
  'Available Today · 04:00 PM',
  'आज उपलब्ध · शाम 4:00 बजे',
  2
),
(
  'vijay-ashish-team',
  'Vijay, Ashish & Helper Team',
  'Commercial Shelving & Helper Crew',
  'कमर्शियल शेल्विंग और हेल्पर टीम (विजय व आशीष)',
  'Showroom Racks, Doors & Window Fitting',
  'दुकान रैक, दरवाजे और खिड़की फिटिंग',
  11, 120,
  'Varanasi & Pindra Region',
  'वाराणसी और पिंडरा क्षेत्र',
  'Dedicated rapid-execution helper team led by Vijay and Ashish, handling multi-tier commercial shop racks, wooden window shutters, and heavy site assembly.',
  'विजय और आशीष के नेतृत्व में कुशल हेल्पर टीम, जो दुकानों के लिए मल्टी-टियर रैक, लकड़ी की खिड़की व दरवाजे की फिटिंग और तेज साइट असेंबली करती है।',
  '["Shop Shelving", "Door & Window Frames", "Site Assembly"]'::jsonb,
  '["दुकान शेल्विंग", "दरवाजा-खिड़की फ्रेम", "साइट असेंबली"]'::jsonb,
  '/assets/aistudio/image_3_2e79b5bb.jpeg',
  '/assets/aistudio/image_3_2e79b5bb.jpeg',
  'Available Tomorrow · 09:30 AM',
  'कल उपलब्ध · सुबह 9:30 बजे',
  3
)
on conflict (id) do nothing;
