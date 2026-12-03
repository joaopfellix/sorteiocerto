-- Registros de sorteio guardados para o link curto do resultado. Só a função sorteio-link lê e escreve.
create table if not exists public.sc_sorteios (
  id text primary key,
  dados jsonb not null,
  ip text,
  criado_em timestamptz not null default now()
);
create index if not exists sc_sorteios_ip_idx on public.sc_sorteios (ip, criado_em desc);
alter table public.sc_sorteios enable row level security;
