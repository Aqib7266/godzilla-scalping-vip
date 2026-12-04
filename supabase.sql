-- GODZILLA SCALPING VIP database setup
-- Run this entire script in Supabase Dashboard > SQL Editor.
-- Do not put your service_role/secret key in website files.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  is_admin boolean not null default false,
  membership_plan text,
  membership_expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tx_hash text not null,
  sender_wallet text,
  amount_usdt numeric(12,2) not null check (amount_usdt > 0),
  plan_code text not null default 'monthly_30d',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists payment_requests_user_id_idx on public.payment_requests(user_id);
create index if not exists payment_requests_status_idx on public.payment_requests(status);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id,email)
  values (new.id,new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_godzilla_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and is_admin = true
  );
$$;

alter table public.profiles enable row level security;
alter table public.payment_requests enable row level security;

drop policy if exists "Users read own profile, admins read all" on public.profiles;
create policy "Users read own profile, admins read all"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_godzilla_admin());

drop policy if exists "Admins update profiles" on public.profiles;
create policy "Admins update profiles"
on public.profiles for update to authenticated
using (public.is_godzilla_admin())
with check (public.is_godzilla_admin());

drop policy if exists "Users create own payment requests" on public.payment_requests;
create policy "Users create own payment requests"
on public.payment_requests for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and reviewed_at is null
);

drop policy if exists "Users read own requests, admins read all" on public.payment_requests;
create policy "Users read own requests, admins read all"
on public.payment_requests for select to authenticated
using (user_id = (select auth.uid()) or public.is_godzilla_admin());

drop policy if exists "Admins update payment requests" on public.payment_requests;
create policy "Admins update payment requests"
on public.payment_requests for update to authenticated
using (public.is_godzilla_admin())
with check (public.is_godzilla_admin());

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.payment_requests to authenticated;

-- IMPORTANT: After your first Google login, run this separately,
-- replacing the email with YOUR Google account email:
-- update public.profiles set is_admin = true where email = 'your-email@gmail.com';
