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
