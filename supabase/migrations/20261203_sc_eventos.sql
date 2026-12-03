-- Contagem anônima de uso: só diz que algo aconteceu, nunca quem fez nem os nomes sorteados.
-- Sem IP, sem cookie, sem identificador. Só a função sorteio-link escreve.
create table if not exists public.sc_eventos (
  id bigint generated always as identity primary key,
  evento text not null check (evento in ('sorteio', 'oferta')),
  tipo text check (tipo in ('instagram', 'nomes', 'numeros')),
  faixa text check (faixa in ('ate50', '51a300', 'mais300')),
  plano text check (plano in ('gratis', 'pro')),
  motivo text check (motivo in ('limite', 'certificado', 'planos')),
  criado_em timestamptz not null default now()
);
create index if not exists sc_eventos_quando_idx on public.sc_eventos (criado_em desc);
alter table public.sc_eventos enable row level security;
