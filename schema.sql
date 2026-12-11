-- Run this in Supabase SQL Editor for a fresh project.
-- Keep the financial-documents bucket PRIVATE.
create extension if not exists pgcrypto;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','ca','staff','security_admin')),
  created_at timestamptz not null default now(),
  primary key(company_id,user_id)
);
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  file_type text,
  status text not null default 'uploaded',
  extracted_preview text,
  created_at timestamptz not null default now()
);
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  date date not null,
  description text not null,
  type text not null check (type in ('income','expense')),
  amount numeric(18,2) not null check (amount > 0),
  source text,
  created_at timestamptz not null default now()
);
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  severity text not null default 'info',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.documents enable row level security;
alter table public.transactions enable row level security;
alter table public.security_events enable row level security;

create or replace function public.is_company_member(cid uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.company_members m where m.company_id=cid and m.user_id=auth.uid()) $$;

create policy "members read their memberships" on public.company_members for select to authenticated using (user_id=auth.uid());
create policy "users create own company" on public.companies for insert to authenticated with check (created_by=auth.uid());
create policy "members read company" on public.companies for select to authenticated using (public.is_company_member(id));
create policy "owner adds self as member" on public.company_members for insert to authenticated with check (user_id=auth.uid() and exists(select 1 from public.companies c where c.id=company_id and c.created_by=auth.uid()));
create policy "members read documents" on public.documents for select to authenticated using (public.is_company_member(company_id));
create policy "members add documents" on public.documents for insert to authenticated with check (public.is_company_member(company_id));
create policy "members read transactions" on public.transactions for select to authenticated using (public.is_company_member(company_id));
create policy "members add transactions" on public.transactions for insert to authenticated with check (public.is_company_member(company_id));
create policy "members update transactions" on public.transactions for update to authenticated using (public.is_company_member(company_id)) with check (public.is_company_member(company_id));
create policy "members read security events" on public.security_events for select to authenticated using (public.is_company_member(company_id));

-- Private storage bucket. Upload paths must begin with the company UUID.
insert into storage.buckets(id,name,public) values('financial-documents','financial-documents',false)
on conflict(id) do update set public=false;
create policy "company members upload files" on storage.objects for insert to authenticated
with check (bucket_id='financial-documents' and public.is_company_member(((storage.foldername(name))[1])::uuid));
create policy "company members read files" on storage.objects for select to authenticated
using (bucket_id='financial-documents' and public.is_company_member(((storage.foldername(name))[1])::uuid));

-- Create the first company after signing in, replacing the name below:
-- insert into public.companies(name,created_by) values('Your Company',auth.uid()) returning id;
-- Then insert company_members(company_id,user_id,role) using returned company id and auth.uid().
