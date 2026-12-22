-- OhmBox - Schema opcional para Supabase (Postgres)
-- Cole no SQL Editor do seu projeto Supabase e configure as env vars na Vercel:
--   SUPABASE_URL=https://xxxx.supabase.co
--   SUPABASE_SERVICE_ROLE_KEY=eyJ...
--   OHMBOX_API_KEY=uma-chave-forte-para-api

create table if not exists public.ohmbox_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.ohmbox_state enable row level security;

-- Apenas service_role acessa diretamente via API do OhmBox
create policy "Service role full access"
  on public.ohmbox_state
  for all
  to service_role
  using (true)
  with check (true);
