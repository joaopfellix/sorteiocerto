// Desenha o resultado de um sorteio. Usado logo depois de sortear e na página pública.
import * as core from './core.js';
import { CONFIG } from './config.js';
import { h, plural, dataBR, ICONE, rotuloTipo, mostrar } from './dom.js';
import { sorteioPro, garantirPro } from './pix.js';

function aviso(texto) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, texto);
  document.body.append(t);
  setTimeout(() => t.remove(), 2400);
}

export async function gerarLink(reg) {
  if (CONFIG.api) {
    try {
      const r = await fetch(`${CONFIG.api}/sorteio-salvar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(reg) });
      if (r.ok) return `${location.origin}/resultado/?id=${(await r.json()).id}`;
    } catch { /* cai no link completo */ }
  }
  return `${location.origin}/resultado/#d=${await core.empacotar(reg)}`;
}

function baixar(blob, nome) {
  const a = h('a', { href: URL.createObjectURL(blob), download: nome });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function regrasEmTexto(reg) {
  const r = reg.regras || {};
  if (reg.tipo === 'numeros') return [reg.repetir ? 'Números podem repetir' : 'Sem números repetidos'];
  const out = [r.umaPorPessoa ? (reg.tipo === 'instagram' ? 'Uma chance por pessoa' : 'Nomes repetidos removidos') : (reg.tipo === 'instagram' ? 'Uma chance por comentário' : 'Nomes repetidos mantidos')];
  if (r.minMencoes) out.push(`Mínimo de ${plural(r.minMencoes, 'amigo marcado', 'amigos marcados')}`);
  if (r.palavra) out.push(`Comentário com a palavra “${r.palavra}”`);
  if (r.excluir?.length) out.push(`Fora do sorteio: ${r.excluir.map((x) => `@${x}`).join(', ')}`);
  return out;
}
export { regrasEmTexto };

export async function pintarResultado(el, reg, { dono = false } = {}) {
  // no grátis o resultado leva a chamada do My Dev Hub; no Pro ela sai
  reg.plano = await sorteioPro(reg) ? 'pro' : 'gratis';
  const marca = reg.plano === 'pro' ? null : h('a', { class: 'marca-mdh', href: 'https://mydevhub.club', target: '_blank', rel: 'noopener' },
    h('span', {}, h('b', {}, 'Precisa de um site ou sistema para o seu negócio?'), h('small', {}, 'Este sorteio é um projeto do My Dev Hub. Conheça em mydevhub.club')),
    h('i', { 'aria-hidden': 'true' }, '→'));
  const selo = h('span', { class: 'selo-ok espera' }, 'Conferindo o sorteio…');
  const nomeArq = (reg.titulo || 'sorteio').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'sorteio';
  let link = dono ? null : location.href;
  const pegarLink = async () => (link ??= await gerarLink(reg));

  const ocupado = async (btn, fn) => {
    const antes = btn.innerHTML;
    btn.disabled = true;
    try { await fn(); } catch (e) { console.error(e); aviso('Não deu certo. Tente de novo.'); }
    btn.disabled = false; btn.innerHTML = antes;
  };

  const bLink = h('button', { class: 'btn pri', type: 'button', html: `${ICONE.link}<span>Copiar link do resultado</span>`, onclick: () => ocupado(bLink, async () => {
    const l = await pegarLink();
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: reg.titulo || 'Resultado do sorteio', url: l }); return; } catch { /* copia */ } }
    await navigator.clipboard.writeText(l);
    aviso('Link copiado');
  }) });
  const bImg = h('button', { class: 'btn', type: 'button', html: `${ICONE.baixar}<span>Imagem para stories</span>`, onclick: () => ocupado(bImg, async () => {
    const { imagemStories } = await import('./saida.js');
    baixar(await imagemStories(reg), `${nomeArq}-stories.png`);
  }) });
  const bPdf = h('button', { class: 'btn', type: 'button', html: `${ICONE.doc}<span>Certificado em PDF</span>`, onclick: () => ocupado(bPdf, async () => {
    if (CONFIG.pagamentoAtivo) {
      if (reg.plano !== 'pro') {
        const passe = await garantirPro('certificado');
        if (!passe) return;
        if (dono) { reg.plano = 'pro'; reg.passe = passe; link = null; marca?.remove(); }
      }
    }
    const { certificadoPDF } = await import('./saida.js');
    baixar(await certificadoPDF(reg, await pegarLink()), `${nomeArq}-certificado.pdf`);
  }) });

  const lista = (itens, classe, prefixo) => h('ol', { class: `ganhadores ${classe}` }, itens.map((g, i) => h('li', {},
    h('span', { class: 'pos' }, prefixo ? `S${i + 1}` : i + 1),
    h('span', { class: 'nome' }, mostrar(reg, g)),
    reg.comentarios?.[g] ? h('span', { class: 'coment' }, `“${reg.comentarios[g]}”`) : h('span', { class: 'coment' }, prefixo ? 'Suplente' : (reg.tipo === 'numeros' ? 'Número sorteado' : 'Ganhador(a)')))));

  const fatos = [
    ['Data e hora', dataBR(reg.quando)],
    ['Tipo', rotuloTipo(reg.tipo)],
    reg.tipo === 'numeros' ? ['Intervalo', `${reg.min.toLocaleString('pt-BR')} a ${reg.max.toLocaleString('pt-BR')}`] : ['Participantes', reg.pessoas.toLocaleString('pt-BR')],
    reg.tipo === 'instagram' && reg.regras?.lidos != null ? ['Comentários lidos', reg.regras.lidos.toLocaleString('pt-BR')] : null,
    ['Regras', regrasEmTexto(reg).join(' · ')],
  ].filter(Boolean);

  const partes = [
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between' },
      h(dono ? 'h2' : 'h1', { style: 'font-size:clamp(24px,4.4vw,36px)' }, reg.titulo || rotuloTipo(reg.tipo)), selo),
    h('p', { class: 'rot' }, reg.tipo === 'numeros' ? 'Números sorteados' : (reg.ganhadores.length > 1 ? 'Ganhadores' : 'Ganhador(a)')),
    lista(reg.ganhadores, '', false),
    reg.suplentes?.length ? h('p', { class: 'rot' }, 'Suplentes, na ordem de chamada') : null,
    reg.suplentes?.length ? lista(reg.suplentes, 'sup', true) : null,
    h('dl', { class: 'fatos' }, fatos.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))),
    h('div', { class: 'acoes-res' }, bLink, bImg, bPdf,
      dono && h('button', { class: 'btn', type: 'button', onclick: () => { el.replaceChildren(); document.querySelector('#ferramenta').scrollIntoView({ behavior: 'smooth' }); } }, 'Novo sorteio')),
  ];

  if (reg.lista) {
    const res = h('p', { class: 'busca-res' });
    const inp = h('input', { type: 'search', placeholder: reg.tipo === 'instagram' ? 'Digite seu @ para ver se participou' : 'Digite um nome para ver se participou', 'aria-label': 'Buscar participante', autocapitalize: 'off' });
    const buscar = () => {
      const q = inp.value.trim().replace(/^@/, '').toLowerCase();
      if (!q) { res.textContent = ''; return; }
      const n = reg.lista.filter((x) => x.toLowerCase() === q).length;
      res.textContent = n ? `Sim, ${mostrar(reg, q)} participou${n > 1 ? ` com ${n} chances` : ''}.` : `${mostrar(reg, q)} não está na lista deste sorteio.`;
      res.style.color = n ? 'var(--acc)' : 'var(--muted)';
    };
    inp.addEventListener('input', buscar);
    partes.push(
      h('p', { class: 'rot' }, 'Você participou?'),
      h('div', { class: 'busca' }, inp), res,
      h('details', { class: 'ajuda' }, h('summary', {}, `Ver os ${plural(reg.lista.length, 'participante', 'participantes')}`),
        h('div', { class: 'lista-part' }, reg.lista.slice(0, 5000).map((x) => h('div', {}, mostrar(reg, x))))));
  }
  partes.push(h('details', { class: 'ajuda' }, h('summary', {}, 'Dados para conferência do sorteio'),
    h('p', { style: 'margin-top:10px' }, 'Com a lista de participantes e a semente abaixo, qualquer pessoa refaz este sorteio e chega nos mesmos nomes. Esta página já faz essa conferência sozinha toda vez que é aberta.'),
    reg.hash && h('p', { class: 'mono', style: 'margin-top:10px' }, `Impressão digital da lista (SHA-256): ${reg.hash}`),
    h('p', { class: 'mono', style: 'margin-top:6px' }, `Semente: ${reg.semente} · Algoritmo v${reg.v}`)));

  el.replaceChildren(h('div', { class: 'cartao', style: dono ? 'margin-top:20px' : '' }, partes), marca);

  let ok = false;
  try { ok = await core.conferir(reg); } catch { ok = false; }
  selo.className = `selo-ok${ok ? '' : ' erro'}`;
  selo.innerHTML = ok ? `${ICONE.check}<span>Sorteio conferido</span>` : '<span>Não confere: este registro foi alterado</span>';
  return ok;
}
