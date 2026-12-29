create table if not exists public.loot_reports (
 id bigint generated always as identity primary key,
 item_name text not null check (char_length(item_name) between 1 and 200),
 x numeric not null check (x between 110 and 220),
 y numeric not null check (y between 115 and 170),
 notes text not null default '' check (char_length(notes) <= 300),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
alter table public.loot_reports enable row level security;
revoke all on public.loot_reports from anon, authenticated;
grant select, insert on public.loot_reports to anon, authenticated;
grant usage, select on sequence public.loot_reports_id_seq to anon, authenticated;
drop policy if exists loot_public_read on public.loot_reports;
create policy loot_public_read on public.loot_reports for select to anon, authenticated using (status = 'approved');
drop policy if exists loot_public_submit on public.loot_reports;
create policy loot_public_submit on public.loot_reports for insert to anon, authenticated with check (status = 'pending');

create table if not exists public.loot_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.loot_admins enable row level security;
revoke all on public.loot_admins from public, anon, authenticated;
create or replace function public.is_loot_admin() returns boolean language sql stable security definer set search_path = '' as $$
 select exists (select 1 from public.loot_admins where user_id = auth.uid());
$$;
revoke all on function public.is_loot_admin() from public;
grant execute on function public.is_loot_admin() to authenticated;
grant update (status) on public.loot_reports to authenticated;
drop policy if exists loot_admin_read on public.loot_reports;
create policy loot_admin_read on public.loot_reports for select to authenticated using (public.is_loot_admin());
drop policy if exists loot_admin_update on public.loot_reports;
create policy loot_admin_update on public.loot_reports for update to authenticated using (public.is_loot_admin() and status = 'pending') with check (public.is_loot_admin() and status in ('approved','rejected'));
-- Luo käyttäjä Authentication > Users, kopioi UUID ja suorita erikseen:
-- insert into public.loot_admins(user_id) values ('OMA-USER-UUID') on conflict do nothing;
