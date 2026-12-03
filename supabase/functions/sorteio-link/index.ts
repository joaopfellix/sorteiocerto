// Sorteio Certo: link curto do resultado.
//   POST /sorteio-link/salvar   guarda o registro do sorteio e devolve { id }
//   GET  /sorteio-link/ver?id=  devolve o registro para a página pública conferir
//   POST /sorteio-link/contar   contagem anônima de uso (sem IP, sem nomes): { evento, tipo?, faixa?, plano?, motivo? }
// A página pública refaz o sorteio com a lista e a semente, então um registro adulterado aparece como não conferido.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ORIGENS = ['https://sorteiocerto.com', 'https://www.sorteiocerto.com'];
const MAX_BYTES = 1_500_000;
const env = (n: string) => Deno.env.get(n) ?? '';
const banco = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

function cors(req: Request) {
  const o = req.headers.get('origin') ?? '';
  return {
    'access-control-allow-origin': ORIGENS.includes(o) ? o : ORIGENS[0],
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'vary': 'origin',
  };
}
const json = (req: Request, corpo: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors(req), 'content-type': 'application/json', ...extra } });

const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
function novoId() {
  const b = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(b, (x) => LETRAS[x % LETRAS.length]).join('');
}

async function salvar(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'sem-ip';
  const texto = await req.text();
  if (texto.length > MAX_BYTES) return json(req, { erro: 'grande' }, 413);
  let reg: Record<string, unknown>;
  try { reg = JSON.parse(texto); } catch { return json(req, { erro: 'formato' }, 400); }
  const ok = reg && typeof reg === 'object' && typeof reg.semente === 'string' && typeof reg.quando === 'string'
    && ['instagram', 'nomes', 'numeros'].includes(String(reg.tipo)) && Array.isArray(reg.ganhadores) && reg.ganhadores.length > 0;
  if (!ok) return json(req, { erro: 'formato' }, 400);
  const haUmaHora = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await banco.from('sc_sorteios').select('id', { count: 'exact', head: true }).eq('ip', ip).gte('criado_em', haUmaHora);
  if ((count ?? 0) >= 40) return json(req, { erro: 'limite' }, 429);
  const id = novoId();
  const { error } = await banco.from('sc_sorteios').insert({ id, dados: reg, ip });
  if (error) { console.error('salvar', error.message); return json(req, { erro: 'servidor' }, 500); }
  return json(req, { id });
}

async function ver(req: Request, url: URL) {
  const id = url.searchParams.get('id') ?? '';
  if (!/^[a-z0-9]{6,20}$/.test(id)) return json(req, { erro: 'id' }, 400);
  const { data, error } = await banco.from('sc_sorteios').select('dados').eq('id', id).maybeSingle();
  if (error) { console.error('ver', error.message); return json(req, { erro: 'servidor' }, 500); }
  if (!data) return json(req, { erro: 'id' }, 404);
  return json(req, data.dados, 200, { 'cache-control': 'public, max-age=300' });
}

const VALE: Record<string, string[]> = {
  evento: ['sorteio', 'oferta'],
  tipo: ['instagram', 'nomes', 'numeros'],
  faixa: ['ate50', '51a300', 'mais300'],
  plano: ['gratis', 'pro'],
  motivo: ['limite', 'certificado', 'planos'],
};
async function contar(req: Request) {
  const texto = await req.text();
  if (texto.length > 300) return json(req, { erro: 'formato' }, 400);
  let e: Record<string, unknown>;
  try { e = JSON.parse(texto); } catch { return json(req, { erro: 'formato' }, 400); }
  if (!e || typeof e !== 'object' || !VALE.evento.includes(String(e.evento))) return json(req, { erro: 'formato' }, 400);
  const linha: Record<string, string> = {};
  for (const k of Object.keys(VALE)) if (VALE[k].includes(String(e[k]))) linha[k] = String(e[k]);
  // trava simples contra enchente: no máximo 600 registros por minuto no total
  const haUmMinuto = new Date(Date.now() - 60_000).toISOString();
  const { count } = await banco.from('sc_eventos').select('id', { count: 'exact', head: true }).gte('criado_em', haUmMinuto);
  if ((count ?? 0) >= 600) return json(req, { ok: false }, 429);
  const { error } = await banco.from('sc_eventos').insert(linha);
  if (error) { console.error('contar', error.message); return json(req, { erro: 'servidor' }, 500); }
  return json(req, { ok: true });
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const rota = url.pathname.split('/').filter(Boolean).pop();
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  try {
    if (rota === 'salvar' && req.method === 'POST') return await salvar(req);
    if (rota === 'ver' && req.method === 'GET') return await ver(req, url);
    if (rota === 'contar' && req.method === 'POST') return await contar(req);
    return json(req, { erro: 'rota' }, 404);
  } catch (e) {
    console.error('falha', String(e));
    return json(req, { erro: 'servidor' }, 500);
  }
});
