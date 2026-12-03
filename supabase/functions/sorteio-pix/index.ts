// Sorteio Certo: Pix do Sync Pay dentro do site.
//   POST /sorteio-pix/criar    cria a cobrança e devolve { id, pix, valor }
//   GET  /sorteio-pix/status   ?id=  devolve { pago, passe? }
//   POST /sorteio-pix/webhook  ?k=   aviso do Sync Pay (cashin.created / cashin.updated)
// Segredo do Sync Pay: SYNCPAY_CLIENT_SECRET (Supabase > Edge Functions > Secrets).
// O resto fica na tabela fechada sc_config: client_id, chave_privada (JWK ECDSA P-256 que assina o passe)
// e webhook_k (chave do endereço do webhook).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SYNC = 'https://api.syncpayments.com.br/api/partner/v1';
const VALOR = 14.9;
const HORAS = 24;
const VALIDADE_PIX_MIN = 30;
const ORIGENS = ['https://sorteiocerto.com', 'https://www.sorteiocerto.com'];

const env = (n: string) => Deno.env.get(n) ?? '';
const banco = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

let config: Record<string, string> | null = null;
async function cfg(nome: string): Promise<string> {
  if (!config) {
    const { data, error } = await banco.from('sc_config').select('nome,valor');
    if (error) throw new Error(`config ${error.message}`);
    config = Object.fromEntries((data ?? []).map((l) => [l.nome, l.valor]));
  }
  return config[nome] ?? '';
}

function cors(req: Request) {
  const o = req.headers.get('origin') ?? '';
  return {
    'access-control-allow-origin': ORIGENS.includes(o) ? o : ORIGENS[0],
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'vary': 'origin',
  };
}
const json = (req: Request, corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors(req), 'content-type': 'application/json', 'cache-control': 'no-store' } });

// ---- Sync Pay ----
let token = { valor: '', ate: 0 };
async function tokenSync(): Promise<string> {
  if (token.valor && Date.now() < token.ate) return token.valor;
  const r = await fetch(`${SYNC}/auth-token`, {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ client_id: await cfg('client_id'), client_secret: env('SYNCPAY_CLIENT_SECRET') }),
  });
  if (!r.ok) throw new Error(`auth ${r.status}`);
  const d = await r.json();
  token = { valor: d.access_token, ate: Date.now() + (Number(d.expires_in ?? 3600) - 120) * 1000 };
  return token.valor;
}
async function sync(caminho: string, opcoes: RequestInit = {}) {
  const t = await tokenSync();
  const r = await fetch(`${SYNC}${caminho}`, { ...opcoes, headers: { ...(opcoes.headers ?? {}), authorization: `Bearer ${t}`, 'content-type': 'application/json', accept: 'application/json' } });
  return { status: r.status, corpo: await r.json().catch(() => ({})) };
}
const pagoNoSync = (s: unknown) => ['completed', 'paid', 'approved'].includes(String(s ?? '').toLowerCase());

// ---- passe assinado ----
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let chave: CryptoKey | null = null;
async function passe(id: string, pagoEm: Date): Promise<string> {
  chave ??= await crypto.subtle.importKey('jwk', JSON.parse(await cfg('chave_privada')), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const ini = Math.floor(pagoEm.getTime() / 1000);
  const dados = b64u(new TextEncoder().encode(JSON.stringify({ id, ini, exp: ini + HORAS * 3600 })));
  const ass = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, new TextEncoder().encode(dados)));
  return `${dados}.${b64u(ass)}`;
}

async function marcarPago(identificador: string) {
  await banco.from('sc_pagamentos').update({ status: 'pago', pago_em: new Date().toISOString() }).eq('identificador', identificador).eq('status', 'pendente');
}

// ---- rotas ----
async function criar(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'sem-ip';
  const haUmaHora = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await banco.from('sc_pagamentos').select('id', { count: 'exact', head: true }).eq('ip', ip).gte('criado_em', haUmaHora);
  if ((count ?? 0) >= 8) return json(req, { erro: 'limite' }, 429);

  const entrada = await req.json().catch(() => ({}));
  const c = entrada?.cliente;
  const corpo: Record<string, unknown> = {
    amount: VALOR,
    description: 'Sorteio Certo Pro 24h',
    webhook_url: `${env('SUPABASE_URL')}/functions/v1/sorteio-pix/webhook?k=${await cfg('webhook_k')}`,
  };
  if (c && typeof c === 'object') {
    corpo.client = {
      name: String(c.name ?? '').slice(0, 120),
      cpf: String(c.cpf ?? '').replace(/\D/g, '').slice(0, 11),
      email: String(c.email ?? '').slice(0, 160),
      phone: String(c.phone ?? '').replace(/\D/g, '').slice(0, 13),
    };
  }
  const r = await sync('/cash-in', { method: 'POST', body: JSON.stringify(corpo) });
  if (r.status === 422 && r.corpo?.errors) {
    // o Sync Pay pediu dados de quem paga: devolve só os nomes dos campos para o site perguntar
    const campos = Object.keys(r.corpo.errors).map((k) => k.replace(/^client\./, ''));
    return json(req, { erro: 'dados', campos }, 422);
  }
  if (r.status >= 300 || !r.corpo?.pix_code || !r.corpo?.identifier) {
    console.error('cash-in', r.status, JSON.stringify(r.corpo).slice(0, 400));
    return json(req, { erro: 'pagamento' }, 502);
  }
  const { data, error } = await banco.from('sc_pagamentos')
    .insert({ identificador: String(r.corpo.identifier), valor: VALOR, pix: String(r.corpo.pix_code), ip })
    .select('id').single();
  if (error) { console.error('banco', error.message); return json(req, { erro: 'pagamento' }, 500); }
  return json(req, { id: data.id, pix: r.corpo.pix_code, valor: VALOR });
}

async function status(req: Request, url: URL) {
  const id = url.searchParams.get('id') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json(req, { erro: 'id' }, 400);
  let { data: p } = await banco.from('sc_pagamentos').select('id,identificador,status,criado_em,pago_em').eq('id', id).maybeSingle();
  if (!p) return json(req, { erro: 'id' }, 404);
  const idade = Date.now() - new Date(p.criado_em).getTime();
  if (p.status !== 'pago' && idade > 8000) {
    // rede de segurança caso o aviso do Sync Pay atrase: pergunta direto para eles
    try {
      const r = await sync(`/transaction/${encodeURIComponent(p.identificador)}`);
      if (pagoNoSync(r.corpo?.data?.status)) {
        await marcarPago(p.identificador);
        ({ data: p } = await banco.from('sc_pagamentos').select('id,identificador,status,criado_em,pago_em').eq('id', id).maybeSingle());
      }
    } catch (e) { console.error('consulta', String(e)); }
  }
  if (p?.status === 'pago' && p.pago_em) return json(req, { pago: true, passe: await passe(p.id, new Date(p.pago_em)) });
  return json(req, { pago: false, expirado: idade > VALIDADE_PIX_MIN * 60_000 });
}

async function webhook(req: Request, url: URL) {
  const k = await cfg('webhook_k');
  if (!k || url.searchParams.get('k') !== k) return new Response('nao', { status: 401 });
  const corpo = await req.json().catch(() => ({}));
  const d = corpo?.data ?? corpo;
  const identificador = String(d?.id ?? d?.identifier ?? d?.reference_id ?? '');
  if (!identificador) return new Response('ok');
  // não confia no corpo do aviso: confirma o status direto no Sync Pay antes de liberar
  try {
    const r = await sync(`/transaction/${encodeURIComponent(identificador)}`);
    if (pagoNoSync(r.corpo?.data?.status)) await marcarPago(identificador);
  } catch (e) { console.error('webhook', String(e)); return new Response('erro', { status: 500 }); }
  return new Response('ok');
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const rota = url.pathname.split('/').filter(Boolean).pop();
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  try {
    if (rota === 'criar' && req.method === 'POST') return await criar(req);
    if (rota === 'status' && req.method === 'GET') return await status(req, url);
    if (rota === 'webhook' && req.method === 'POST') return await webhook(req, url);
    return json(req, { erro: 'rota' }, 404);
  } catch (e) {
    console.error('falha', String(e));
    return json(req, { erro: 'pagamento' }, 500);
  }
});
