create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.cards_seed (
  id text primary key,
  name text not null,
  updated_at timestamptz not null default now()
);

alter table public.cards_seed enable row level security;

create policy "Anyone reads cards_seed"
  on public.cards_seed for select
  using (true);

create policy "Admins write cards_seed"
  on public.cards_seed for all
  to authenticated
  using (has_role(auth.uid(), 'admin'::app_role))
  with check (has_role(auth.uid(), 'admin'::app_role));