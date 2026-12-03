// Tela do sorteador. O modo vem de <body data-modo="instagram|nomes|numeros">.
import * as core from './core.js';
import { CONFIG } from './config.js';
import { contar, faixa } from './contar.js';
import { h, $, plural, ICONE, mostrar } from './dom.js';
import { tocarPalco } from './palco.js';
import { pintarResultado } from './resultado-ui.js';

const modo = document.body.dataset.modo;
const raiz = $('#ferramenta');

const EXEMPLO_IG = `mari.confeitaria
@ana.luiza @bruninhasouza quero muito esse kit!
2 d
4 curtidas
Responder
pedrohenrique.fit
@joaovitor_ @carol.mds bora
2 d
Responder
studio.bela
@nati.oliveira @rafa_costa @duda.lima participando
1 d
1 curtida
Responder
lucas.barbearia
eu quero
1 d
Responder
ju_ferreira22
@thaisa.m @bia.rocha amei
1 d
Responder
mari.confeitaria
@leticia.santos @camis_ mais uma chance
23 h
Responder
dona.flor.atelie
@vovo.cida @mirela.art lindo demais
20 h
Responder
caio.viagens
@gabi.trips @fe.mochilao quero
18 h
Responder
bela.moda.store
@clara.fashion @isa.looks participando
9 h
Responder
tiago_runner
@maratona.go @duda.corre
3 h
Responder`;

const EXEMPLO_NOMES = `Ana Beatriz
Bruno Carvalho
Camila Duarte
Diego Ferreira
Eduarda Lima
Felipe Moraes
Gabriela Nunes
Henrique Prado`;

const est = { ganhadores: 1, suplentes: 0, mencoes: 0, umaPorPessoa: true };

const AJUDA = {
  Ganhadores: 'Quantas pessoas vão ganhar o prêmio.',
  Suplentes: 'São os reservas. Se um ganhador não responder ou não cumprir as regras, o prêmio passa para o primeiro suplente, depois para o segundo, e assim por diante.',
  'Amigos marcados (mínimo)': 'Quantos amigos a pessoa precisa marcar com @ no comentário para participar. Com 0, qualquer comentário vale.',
  'Contas fora do sorteio': 'Perfis que não podem ganhar, como o da própria loja e o de parceiros. Separe por vírgula.',
  'Palavra obrigatória (opcional)': 'Só participam os comentários que tiverem essa palavra. Deixe vazio para aceitar todos.',
  uma: 'Ligado, quem comentou várias vezes entra uma vez só. Desligado, cada comentário é uma chance a mais.',
  repetidos: 'Ligado, um nome que aparece mais de uma vez na lista entra uma vez só. Desligado, cada repetição é uma chance a mais.',
};

// O "i" de informação: abre no toque ou no clique, e também ao passar o mouse.
function info(chave, nome = chave) {
  const texto = AJUDA[chave];
  if (!texto) return null;
  const caixa = h('span', { class: 'inf' });
  const botao = h('button', { type: 'button', 'aria-label': `O que é: ${nome}`, 'aria-expanded': 'false', onclick: (e) => {
    e.preventDefault(); e.stopPropagation();
    const abrir = !caixa.classList.contains('on');
    document.querySelectorAll('.inf.on').forEach((x) => { x.classList.remove('on'); x.firstChild.setAttribute('aria-expanded', 'false'); });
    caixa.classList.toggle('on', abrir); botao.setAttribute('aria-expanded', String(abrir));
  } }, 'i');
  caixa.append(botao, h('span', { class: 'bal', role: 'tooltip' }, texto));
  return caixa;
}
document.addEventListener('click', () => document.querySelectorAll('.inf.on').forEach((x) => { x.classList.remove('on'); x.firstChild.setAttribute('aria-expanded', 'false'); }));
const comInfo = (rotulo) => [rotulo, info(rotulo)];

function contador(rotulo, chave, min, max) {
  const inp = h('input', { type: 'number', inputmode: 'numeric', min, max, value: est[chave], 'aria-label': rotulo });
  const ajusta = (v) => {
    est[chave] = Math.max(min, Math.min(max, Number.isFinite(v) ? Math.round(v) : min));
    inp.value = est[chave];
    atualizar();
  };
  inp.addEventListener('change', () => ajusta(parseInt(inp.value, 10)));
  return h('div', { class: 'campo' },
    h('span', {}, comInfo(rotulo)),
    h('div', { class: 'cont' },
      h('button', { type: 'button', 'aria-label': `Diminuir ${rotulo}`, onclick: () => ajusta(est[chave] - 1) }, '−'),
      inp,
      h('button', { type: 'button', 'aria-label': `Aumentar ${rotulo}`, onclick: () => ajusta(est[chave] + 1) }, '+')));
}

function campoTexto(rotulo, id, placeholder, classe = '') {
  return h('div', { class: `campo ${classe}` },
    h('span', {}, h('label', { for: id }, rotulo), info(rotulo)),
    h('input', { type: 'text', id, placeholder, autocomplete: 'off', oninput: atualizar }));
}

function passo(n, titulo, dica, ...corpo) {
  return h('section', { class: 'passo' },
    h('header', {}, h('span', { class: 'n' }, `0${n}`), h('h2', {}, titulo), dica && h('span', { class: 'dica' }, dica)),
    ...corpo);
}

// ---------- montagem ----------

const area = modo !== 'numeros' && h('textarea', {
  id: 'entrada', spellcheck: 'false', autocapitalize: 'off', 'aria-label': modo === 'instagram' ? 'Comentários' : 'Nomes',
  placeholder: modo === 'instagram'
    ? 'Cole aqui os comentários do post.\n\nPode ser copiado direto do Instagram, ou uma lista assim:\n@maria quero muito @ana @bia\n@pedro participando @joao @caio'
    : 'Um nome por linha, ou separados por vírgula.\n\nAna Beatriz\nBruno Carvalho\nCamila Duarte',
  oninput: atualizar,
});
const contagem = h('span', { class: 'conta vazio' });
const avisos = h('div');
const lidos = h('div');
const resumo = h('div', { class: 'resumo' });
const botao = h('button', { class: 'btn pri gde', type: 'button', onclick: sortearAgora }, 'Sortear agora');
const saida = h('div', { id: 'saida' });

function montar() {
  const partes = [];
  if (modo === 'numeros') {
    partes.push(passo(1, 'Intervalo', 'Do menor ao maior número',
      h('div', { class: 'regras' },
        h('div', { class: 'campo' }, h('label', { for: 'min' }, 'De'), h('input', { class: 'solto', type: 'number', inputmode: 'numeric', id: 'min', value: 1, oninput: atualizar })),
        h('div', { class: 'campo' }, h('label', { for: 'max' }, 'Até'), h('input', { class: 'solto', type: 'number', inputmode: 'numeric', id: 'max', value: 100, oninput: atualizar })),
        contador('Quantos números', 'ganhadores', 1, 500),
        h('label', { class: 'liga campo dupla' }, h('input', { type: 'checkbox', id: 'repetir', onchange: atualizar }), 'Permitir número repetido'))));
  } else {
    const arq = h('input', { type: 'file', accept: '.txt,.csv,text/plain,text/csv', class: 'sr', onchange: async () => {
      if (arq.files[0]) { area.value = await arq.files[0].text(); atualizar(); }
    } });
    partes.push(passo(1, modo === 'instagram' ? 'Comentários do post' : 'Nomes', modo === 'instagram' ? 'Cole a lista ou envie um arquivo' : 'Cole a lista de participantes',
      area,
      h('div', { class: 'sob' }, contagem,
        h('div', { class: 'acoes' },
          h('button', { class: 'txt', type: 'button', onclick: () => { area.value = modo === 'instagram' ? EXEMPLO_IG : EXEMPLO_NOMES; atualizar(); } }, 'Usar exemplo'),
          h('button', { class: 'txt', type: 'button', onclick: () => arq.click() }, 'Enviar arquivo'),
          h('button', { class: 'txt', type: 'button', onclick: () => { area.value = ''; atualizar(); area.focus(); } }, 'Limpar')), arq),
      avisos, lidos,
      modo === 'instagram' && h('details', { class: 'ajuda' },
        h('summary', {}, 'Como copiar os comentários do Instagram'),
        h('ol', {},
          h('li', {}, 'Abra o post do sorteio no instagram.com pelo computador.'),
          h('li', {}, 'Role os comentários e clique em “carregar mais” até aparecerem todos.'),
          h('li', {}, 'Selecione do primeiro ao último comentário, copie e cole aqui.'),
          h('li', {}, 'Confira a contagem logo abaixo da caixa. Ela mostra quantos comentários e pessoas foram reconhecidos.')))));

    const regras = [contador('Ganhadores', 'ganhadores', 1, 100), contador('Suplentes', 'suplentes', 0, 100)];
    if (modo === 'instagram') {
      regras.push(contador('Amigos marcados (mínimo)', 'mencoes', 0, 10));
      regras.push(h('label', { class: 'liga campo larga' },
        h('input', { type: 'checkbox', id: 'uma', checked: true, onchange: (e) => { est.umaPorPessoa = e.target.checked; atualizar(); } }),
        h('span', {}, 'Cada pessoa participa uma vez, mesmo comentando várias'), info('uma', 'uma participação por pessoa')));
      regras.push(campoTexto('Contas fora do sorteio', 'excluir', '@sualoja, @parceiro', 'dupla'));
      regras.push(campoTexto('Palavra obrigatória (opcional)', 'palavra', 'ex.: quero'));
    } else {
      regras.push(h('label', { class: 'liga campo' },
        h('input', { type: 'checkbox', id: 'uma', checked: true, onchange: (e) => { est.umaPorPessoa = e.target.checked; atualizar(); } }),
        h('span', {}, 'Remover nomes repetidos'), info('repetidos', 'remover nomes repetidos')));
    }
    partes.push(passo(2, 'Regras', 'Ajuste como quiser', h('div', { class: 'regras' }, regras)));
  }
  partes.push(passo(modo === 'numeros' ? 2 : 3, 'Sortear', 'A animação abre em tela cheia',
    h('div', { class: 'regras', style: 'margin-bottom:16px' }, campoTexto('Nome do sorteio (opcional)', 'titulo', modo === 'numeros' ? 'ex.: Rifa solidária da turma' : 'ex.: Sorteio de Natal da Loja Bela', 'larga')),
    h('div', { class: 'fecha' }, resumo, botao)));
  raiz.replaceChildren(h('div', { class: 'ferramenta' }, partes), saida);
  atualizar();
}

// ---------- leitura do que foi digitado ----------

function lerEstado() {
  const titulo = $('#titulo')?.value.trim() || '';
  if (modo === 'numeros') {
    const min = parseInt($('#min').value, 10), max = parseInt($('#max').value, 10);
    const repetir = $('#repetir').checked;
    const ordem = Number.isSafeInteger(min) && Number.isSafeInteger(max) && max > min;
    const grande = ordem && max - min + 1 > core.INTERVALO_MAX;
    const ok = ordem && !grande;
    const tamanho = ok ? max - min + 1 : 0;
    return { titulo, min, max, repetir, ok, grande, tamanho, qtd: repetir ? est.ganhadores : Math.min(est.ganhadores, tamanho) };
  }
  if (modo === 'nomes') {
    const nomes = core.lerNomes(area.value, est.umaPorPessoa);
    return { titulo, chaves: nomes, total: nomes.length, pessoas: new Set(nomes.map((n) => n.toLowerCase())).size };
  }
  const lido = core.lerComentarios(area.value);
  const regras = {
    umaPorPessoa: est.umaPorPessoa, minMencoes: est.mencoes,
    excluir: ($('#excluir')?.value || '').split(/[\s,;]+/).filter(Boolean),
    palavra: $('#palavra')?.value || '',
  };
  const r = core.aplicarRegras(lido.entradas, regras);
  return { titulo, lido, regras, validas: r.validas, motivo: r.motivo, chaves: r.validas.map((e) => e.usuario), total: r.validas.length, pessoas: r.pessoas };
}

function atualizar() {
  const s = lerEstado();
  if (modo === 'numeros') {
    botao.disabled = !s.ok;
    resumo.replaceChildren(s.ok
      ? h('span', {}, h('b', {}, plural(s.qtd, 'número', 'números')), ` entre ${s.min.toLocaleString('pt-BR')} e ${s.max.toLocaleString('pt-BR')}`)
      : s.grande ? 'Esse intervalo é grande demais. Use números menores.' : 'O número final precisa ser maior que o inicial.');
    return;
  }
  const temTexto = area.value.trim().length > 0;
  contagem.className = `conta${temTexto ? '' : ' vazio'}`;
  avisos.replaceChildren();
  lidos.replaceChildren();
  if (!temTexto) {
    contagem.textContent = modo === 'instagram' ? 'Nenhum comentário ainda' : 'Nenhum nome ainda';
  } else if (modo === 'instagram') {
    const n = s.lido.entradas.length;
    const pessoas = new Set(s.lido.entradas.map((e) => e.usuario)).size;
    contagem.replaceChildren(h('b', {}, n.toLocaleString('pt-BR')), ` ${n === 1 ? 'comentário' : 'comentários'} de `, h('b', {}, pessoas.toLocaleString('pt-BR')), ` ${pessoas === 1 ? 'pessoa' : 'pessoas'}`);
    if (s.lido.ignoradas.length) {
      avisos.append(h('p', { class: 'aviso alerta' }, `${plural(s.lido.ignoradas.length, 'linha não foi reconhecida', 'linhas não foram reconhecidas')} como comentário. Exemplo: “${s.lido.ignoradas[0].slice(0, 60)}”. Use o formato @usuario comentário.`));
    }
    if (n) {
      lidos.append(h('details', { class: 'ajuda' }, h('summary', {}, 'Conferir como os comentários foram lidos'),
        h('div', { class: 'lidos' }, s.lido.entradas.slice(0, 200).map((e) => h('div', {}, h('b', {}, `@${e.usuario}`), h('span', {}, e.texto || '(sem texto)'))))));
    }
  } else {
    contagem.replaceChildren(h('b', {}, s.total.toLocaleString('pt-BR')), ` ${s.total === 1 ? 'nome' : 'nomes'}`);
  }

  const cortes = [];
  if (modo === 'instagram' && temTexto) {
    const m = s.motivo;
    if (m.repetidas) cortes.push(plural(m.repetidas, 'repetido', 'repetidos'));
    if (m.semMencoes) cortes.push(`${m.semMencoes} sem ${plural(est.mencoes, 'amigo marcado', 'amigos marcados')}`);
    if (m.excluidas) cortes.push(plural(m.excluidas, 'de conta excluída', 'de contas excluídas'));
    if (m.semPalavra) cortes.push(`${m.semPalavra} sem a palavra`);
  }
  const quer = est.ganhadores + est.suplentes;
  botao.disabled = s.pessoas < 1;
  const linhas = [h('span', {}, 'Valem para o sorteio: ', h('b', {}, plural(s.pessoas, 'participante', 'participantes')), modo === 'instagram' && !est.umaPorPessoa && s.total !== s.pessoas ? ` (${s.total} chances)` : '')];
  if (cortes.length) linhas.push(h('small', {}, `Ficaram de fora: ${cortes.join(', ')}.`));
  if (s.pessoas > 0 && quer > s.pessoas) linhas.push(h('small', {}, `Você pediu ${quer} sorteados, mas só há ${s.pessoas}. Todos serão sorteados.`));
  if (CONFIG.pagamentoAtivo && s.pessoas > CONFIG.limiteGratis) linhas.push(h('small', {}, `Acima de ${CONFIG.limiteGratis} participantes o sorteio é Pro: R$ ${CONFIG.precoPro} no Pix, liberado na hora.`));
  resumo.replaceChildren(...linhas);
}

// ---------- sorteio ----------

async function sortearAgora() {
  const s = lerEstado();
  let passe = null;
  if (CONFIG.pagamentoAtivo) {
    const { passeAtivo, pedirPro } = await import('./pix.js');
    passe = (await passeAtivo())?.passe || null;
    if (!passe && modo !== 'numeros' && s.pessoas > CONFIG.limiteGratis) {
      passe = await pedirPro('limite');
      if (!passe) return;
    }
  }
  botao.disabled = true;
  const semente = core.novaSemente();
  const reg = { v: core.VERSAO_ALGORITMO, tipo: modo, titulo: s.titulo, quando: new Date().toISOString(), semente, plano: passe ? 'pro' : 'gratis' };
  if (passe) reg.passe = passe;

  if (modo === 'numeros') {
    Object.assign(reg, { min: s.min, max: s.max, repetir: s.repetir, total: s.tamanho, pessoas: s.tamanho, suplentes: [] });
    reg.ganhadores = await core.sortearNumeros(s.min, s.max, s.qtd, semente, s.repetir);
  } else {
    const todos = await core.sortear(s.chaves, est.ganhadores + est.suplentes, semente);
    Object.assign(reg, {
      lista: s.chaves, hash: await core.hashLista(s.chaves), total: s.total, pessoas: s.pessoas,
      ganhadores: todos.slice(0, est.ganhadores), suplentes: todos.slice(est.ganhadores),
    });
    if (modo === 'instagram') {
      reg.regras = { umaPorPessoa: s.regras.umaPorPessoa, minMencoes: s.regras.minMencoes, excluir: s.regras.excluir.map((x) => x.replace(/^@/, '').toLowerCase()), palavra: s.regras.palavra.trim(), lidos: s.lido.entradas.length };
      reg.comentarios = {};
      for (const g of todos) {
        const e = s.validas.find((x) => x.usuario === g);
        if (e?.texto) reg.comentarios[g] = e.texto.slice(0, 180);
      }
    } else {
      reg.regras = { umaPorPessoa: est.umaPorPessoa };
    }
  }

  contar('sorteio', { tipo: modo, faixa: faixa(reg.pessoas || 0), plano: reg.plano });
  const amostra = modo === 'numeros' ? null : s.chaves.map((c) => mostrar(reg, c));
  await tocarPalco(reg, amostra);
  botao.disabled = false;
  await pintarResultado(saida, reg, { dono: true });
  saida.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

montar();

// Para os testes de tela e para quem quiser conferir no console.
window.sorteioCerto = { core, ICONE };
