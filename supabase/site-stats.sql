-- site_stats: footer visitor counter (2026-12-02 user request).
-- Single row (id = 1) holding the cumulative visitor count shown in the
-- footer ("访问人数"). Counting rule: one count per browser per day —
-- the footer component posts to /api/visit at most once per local day
-- (localStorage flag), so the number is closer to "人数" than raw PV.
-- Run this file alone in Supabase Dashboard > SQL Editor (it does not
-- depend on any other table), or run the whole schema.sql — this is
-- also section 11 there. Re-runnable.
create table if not exists public.site_stats (
  id int primary key,
  visits bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.site_stats enable row level security;
drop policy if exists "public read site_stats" on public.site_stats;
create policy "public read site_stats" on public.site_stats
  for select using (true);

-- Atomic increment, called by /api/visit (anon). SECURITY DEFINER so it
-- can write despite RLS (no public write policy on purpose).
create or replace function public.increment_site_visits()
returns bigint
language plpgsql
security definer
as $$
declare
  v bigint;
begin
  insert into public.site_stats (id, visits) values (1, 1)
    on conflict (id) do update
      set visits = public.site_stats.visits + 1, updated_at = now()
    returning visits into v;
  return v;
end;
$$;
