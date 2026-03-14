-- AgendaPop Database Schema
-- Run this in your Supabase SQL Editor

-- Profiles table (one per user)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  business_name text not null default '',
  whatsapp_number text not null default '',
  branch_type text not null default 'beleza',
  custom_branch_data jsonb,
  work_days integer[] not null default '{1,2,3,4,5}',
  work_start_time text not null default '08:00',
  work_end_time text not null default '18:00',
  plan text not null default 'bronze',
  username text unique,
  description text,
  instagram_url text,
  maps_url text,
  portfolio_images text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (user_id = auth.uid());

-- Public profiles readable by anyone (for public booking page)
create policy "Public can read profiles by username"
  on public.profiles for select
  to anon
  using (username is not null);

-- Appointments table
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  client_name text not null,
  client_phone text not null,
  service text not null,
  date text not null, -- YYYY-MM-DD
  time text not null, -- HH:mm
  is_new boolean not null default true,
  extra_field text,
  price numeric(10,2),
  status text not null default 'confirmed', -- confirmed, cancelled
  created_at timestamptz not null default now()
);

alter table public.appointments enable row level security;

create policy "Users can manage own appointments"
  on public.appointments for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Anon can insert appointments (public booking)
create policy "Anon can insert appointments"
  on public.appointments for insert
  to anon
  with check (true);

-- Anon can read appointments to check booked times (public booking)
create policy "Anon can read appointment times"
  on public.appointments for select
  to anon
  using (true);

-- Waitlist table
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  client_name text not null,
  client_phone text not null,
  date text not null,
  notified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

create policy "Users can manage own waitlist"
  on public.waitlist for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Anon can insert into waitlist (public booking page)
create policy "Anon can join waitlist"
  on public.waitlist for insert
  to anon
  with check (true);

-- Payments table
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  plan text not null,
  status text not null default 'pending', -- pending, approved, rejected
  provider text not null default 'mercadopago',
  external_id text,
  amount numeric(10,2) not null,
  created_at timestamptz not null default now()
);

alter table public.payments enable row level security;

create policy "Users can read own payments"
  on public.payments for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert own payments"
  on public.payments for insert
  to authenticated
  with check (user_id = auth.uid());

-- Notifications table
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create policy "Users can manage own notifications"
  on public.notifications for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id)
  values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Updated_at trigger for profiles
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();
