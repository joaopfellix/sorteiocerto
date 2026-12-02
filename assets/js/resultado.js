// Página pública do resultado: abre o registro (do servidor ou do próprio link) e confere.
import * as core from './core.js';
import { CONFIG } from './config.js';
import { h, $ } from './dom.js';
import { pintarResultado } from './resultado-ui.js';

const el = $('#resultado');

async function abrir() {
  const id = new URLSearchParams(location.search).get('id');
  const pacote = location.hash.match(/d=([\w-]+)/)?.[1];
  if (id && CONFIG.api) {
    const r = await fetch(`${CONFIG.api}/sorteio-ver?id=${encodeURIComponent(id)}`);
    if (!r.ok) throw new Error('não encontrado');
    return r.json();
  }
  if (pacote) return core.desempacotar(pacote);
  throw new Error('sem dados');
}

try {
  const reg = await abrir();
  document.title = `${reg.titulo || 'Resultado do sorteio'} | Sorteio Certo`;
  await pintarResultado(el, reg);
  $('#chamada').hidden = false;
} catch {
  el.replaceChildren(h('div', { class: 'cartao' },
    h('h1', { style: 'font-size:28px' }, 'Resultado não encontrado'),
    h('p', { style: 'color:var(--muted);margin-top:10px' }, 'O link está incompleto ou foi cortado ao ser copiado. Peça o link de novo para quem fez o sorteio.'),
    h('a', { class: 'btn pri', href: '/', style: 'margin-top:18px' }, 'Fazer um sorteio')));
}
