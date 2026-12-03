// Página pública do resultado: abre o registro (do servidor ou do próprio link) e confere.
import * as core from './core.js';
import { CONFIG } from './config.js';
import { h, $ } from './dom.js';
import { pintarResultado } from './resultado-ui.js';

const el = $('#resultado');
let exemplo = false;

async function abrir() {
  const busca = new URLSearchParams(location.search);
  const id = busca.get('id');
  if (busca.has('exemplo')) {
    const r = await fetch('/assets/exemplo.json');
    if (!r.ok) throw new Error('não encontrado');
    exemplo = true;
    return r.json();
  }
  const pacote = location.hash.match(/d=([\w-]+)/)?.[1];
  if (id && CONFIG.api) {
    const r = await fetch(`${CONFIG.api}/ver?id=${encodeURIComponent(id)}`);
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
  if (exemplo) el.prepend(h('div', { class: 'aviso-exemplo' },
    h('span', {}, h('b', {}, 'Este é um resultado de exemplo.'), ' Os nomes são fictícios. É esta página que você compartilha depois do seu sorteio.'),
    h('a', { class: 'btn pri', href: '/#ferramenta' }, 'Fazer meu sorteio')));
  $('#chamada').hidden = false;
} catch {
  el.replaceChildren(h('div', { class: 'cartao' },
    h('h1', { style: 'font-size:28px' }, 'Resultado não encontrado'),
    h('p', { style: 'color:var(--muted);margin-top:10px' }, 'O link está incompleto ou foi cortado ao ser copiado. Peça o link de novo para quem fez o sorteio.'),
    h('a', { class: 'btn pri', href: '/', style: 'margin-top:18px' }, 'Fazer um sorteio')));
}
