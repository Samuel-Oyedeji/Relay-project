-- Run in a dedicated Supabase project's SQL Editor as the database owner.
begin;
create table if not exists public.relay_state (
  id text primary key,
  data text not null,
  expires bigint not null
);
alter table public.relay_state enable row level security;
revoke all on public.relay_state from anon, authenticated;
create index if not exists relay_state_expiry_idx on public.relay_state (expires);
commit;
