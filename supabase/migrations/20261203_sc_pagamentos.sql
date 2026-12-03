-- Pagamentos Pix do Sorteio Certo. Só a função sorteio-pix (service role) lê e escreve aqui.
create table if not exists public.sc_pagamentos (
  id uuid primary key default gen_random_uuid(),
  identificador text unique,          -- id da cobrança no Sync Pay
  valor numeric(10,2) not null,
  pix text not null,                  -- código copia e cola
  status text not null default 'pendente',  -- pendente | pago
  ip text,
  criado_em timestamptz not null default now(),
  pago_em timestamptz
);
create index if not exists sc_pagamentos_ip_idx on public.sc_pagamentos (ip, criado_em desc);
alter table public.sc_pagamentos enable row level security;
-- sem políticas de propósito: ninguém acessa pela chave pública.
