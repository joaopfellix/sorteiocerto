// Sorteio Certo: núcleo do sorteio. Sem dependências, roda no navegador e no Node.
// Tudo aqui é determinístico a partir de (lista, semente): é o que torna o sorteio auditável.

export const VERSAO_ALGORITMO = 1;

const enc = new TextEncoder();

export function hex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256(texto) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(texto)));
}

export function novaSemente() {
  return hex(crypto.getRandomValues(new Uint8Array(16)));
}

// Impressão digital da lista: muda se alguém trocar, tirar ou reordenar um participante.
// Maior intervalo que o gerador cobre sem viés (48 bits por sorteio).
export const INTERVALO_MAX = 2 ** 48;

export function hashLista(chaves) {
  return sha256(chaves.join('\n'));
}

// Gerador: bloco i = SHA-256(semente:i). Cada sorteio de índice usa 48 bits
// com rejeição, para não favorecer nenhuma posição da lista.
export function criarGerador(semente) {
  let contador = 0;
  return async function inteiro(n) {
    const total = 2 ** 48;
    if (!Number.isInteger(n) || n < 1 || n > total) throw new Error('intervalo inválido');
    const limite = total - (total % n);
    for (;;) {
      const h = await sha256(`${semente}:${contador++}`);
      const v = parseInt(h.slice(0, 12), 16);
      if (v < limite) return v % n;
    }
  };
}

// Sorteia `quantidade` chaves distintas. Quem sai leva junto todas as suas entradas,
// então ninguém ganha duas vezes mesmo comentando várias vezes.
export async function sortear(chaves, quantidade, semente) {
  const inteiro = criarGerador(semente);
  let restantes = chaves.slice();
  const escolhidos = [];
  while (escolhidos.length < quantidade && restantes.length) {
    const chave = restantes[await inteiro(restantes.length)];
    escolhidos.push(chave);
    restantes = restantes.filter((c) => c !== chave);
  }
  return escolhidos;
}

export async function sortearNumeros(min, max, quantidade, semente, repetir = false) {
  const inteiro = criarGerador(semente);
  const tamanho = max - min + 1;
  const saida = [];
  if (repetir) {
    for (let i = 0; i < quantidade; i++) saida.push(min + (await inteiro(tamanho)));
    return saida;
  }
  // Sem repetição: escolhe a k-ésima posição ainda livre, sem montar o intervalo inteiro.
  const usados = [];
  const n = Math.min(quantidade, tamanho);
  for (let i = 0; i < n; i++) {
    let v = min + (await inteiro(tamanho - i));
    for (const u of usados) if (u <= v) v++;
    usados.push(v);
    usados.sort((a, b) => a - b);
    saida.push(v);
  }
  return saida;
}

// ---------- leitura de comentários ----------

const USUARIO = /^@?([A-Za-z0-9._]{1,30})$/;
const RUIDO = [
  /^\d+\s*(s|seg|min|m|h|d|sem|w|semanas?|dias?|horas?|minutos?|anos?|a)\.?$/i,
  /^(responder|reply|curtir|like|editado|edited|verificado|verified|fixado|pinned|autor|author)$/i,
  /^\d[\d.,]*\s*(mil\s*)?(curtidas?|likes?|respostas?|replies)$/i,
  /^ver (tradução|traducao|mais|todas?|respostas?|outras?)\b.*$/i,
  /^(see|view|hide) (translation|more|all|replies)\b.*$/i,
  /^ocultar respostas?.*$/i,
  /^foto do perfil de .*$/i,
  /^.*'s profile picture$/i,
  /^[•·\-–—|]+$/,
  /^curtido pelo criador$/i,
];

const ehRuido = (l) => RUIDO.some((r) => r.test(l));
const limparUsuario = (u) => u.replace(/^@/, '').toLowerCase();
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function contarMencoes(texto, dono = '') {
  const achados = texto.match(/@[A-Za-z0-9._]{1,30}/g) || [];
  const unicos = new Set(achados.map((m) => limparUsuario(m.replace(/\.+$/, ''))));
  unicos.delete(limparUsuario(dono));
  return unicos.size;
}

// Aceita três jeitos de colar:
//  1) uma pessoa por linha:          @maria   ou   maria
//  2) usuário e comentário na linha: @maria quero muito @ana   |   maria: quero   |   maria,quero
//  3) copiado direto do Instagram no computador (usuário, comentário, "2 sem", "Responder"...)
export function lerComentarios(bruto) {
  const linhas = bruto.replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
  const comRuido = linhas.filter(ehRuido).length;
  const entradas = [];
  const ignoradas = [];

  if (comRuido >= 2 && comRuido >= linhas.length * 0.15) {
    let atual = null;
    for (const l of linhas) {
      if (ehRuido(l)) {
        if (atual) { entradas.push(atual); atual = null; }
        continue;
      }
      const m = l.match(USUARIO);
      if (!atual) {
        if (m) atual = { usuario: limparUsuario(m[1]), texto: '' };
        else {
          const junto = l.match(/^@?([A-Za-z0-9._]{1,30})\s+(.+)$/);
          if (junto) atual = { usuario: limparUsuario(junto[1]), texto: junto[2] };
          else ignoradas.push(l);
        }
      } else {
        atual.texto = atual.texto ? `${atual.texto} ${l}` : l;
      }
    }
    if (atual) entradas.push(atual);
    return { formato: 'instagram', entradas, ignoradas };
  }

  for (const l of linhas) {
    const csv = l.replace(/^"|"$/g, '');
    let m;
    if (/^(https?:\/\/|www\.)/i.test(csv)) {
      ignoradas.push(l);
    } else if ((m = csv.match(USUARIO))) {
      entradas.push({ usuario: limparUsuario(m[1]), texto: '' });
    } else if ((m = csv.match(/^@([A-Za-z0-9._]{1,30})[\s:;,|-]+(.*)$/))) {
      entradas.push({ usuario: limparUsuario(m[1]), texto: m[2].trim() });
    } else if ((m = csv.match(/^([A-Za-z0-9._]{1,30})"?\s*[:;,|\t]\s*"?(.*)$/))) {
      if (/^(usuario|usuário|username|user|nome|name)$/i.test(m[1])) continue; // cabeçalho de planilha
      entradas.push({ usuario: limparUsuario(m[1]), texto: m[2].trim() });
    } else {
      ignoradas.push(l);
    }
  }
  return { formato: 'linhas', entradas, ignoradas };
}

// Aplica as regras e devolve as entradas que valem para o sorteio.
export function aplicarRegras(entradas, regras = {}) {
  const { umaPorPessoa = true, minMencoes = 0, excluir = [], palavra = '' } = regras;
  const fora = new Set(excluir.map(limparUsuario).filter(Boolean));
  const termo = semAcento(palavra.trim());
  const vistos = new Set();
  const validas = [];
  const motivo = { excluidas: 0, semMencoes: 0, semPalavra: 0, repetidas: 0 };
  for (const e of entradas) {
    if (fora.has(e.usuario)) { motivo.excluidas++; continue; }
    if (minMencoes > 0 && contarMencoes(e.texto, e.usuario) < minMencoes) { motivo.semMencoes++; continue; }
    if (termo && !semAcento(e.texto).includes(termo)) { motivo.semPalavra++; continue; }
    if (umaPorPessoa && vistos.has(e.usuario)) { motivo.repetidas++; continue; }
    vistos.add(e.usuario);
    validas.push(e);
  }
  return { validas, pessoas: vistos.size, motivo };
}

export function lerNomes(bruto, removerRepetidos = true) {
  const partes = bruto.replace(/\r/g, '').split(/\n|;|,(?!\s*\d)/).map((s) => s.trim().replace(/^(?:[-–—•*·]+|\d{1,4}[.)])\s+/, '').replace(/\s+/g, ' ')).filter(Boolean);
  if (!removerRepetidos) return partes;
  const vistos = new Set();
  return partes.filter((p) => {
    const k = p.toLowerCase();
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

// ---------- registro do sorteio ----------

// Refaz o sorteio a partir do registro e diz se bate. É o que a página pública roda.
export async function conferir(reg) {
  if (reg.tipo === 'numeros') {
    const n = await sortearNumeros(reg.min, reg.max, reg.ganhadores.length, reg.semente, !!reg.repetir);
    return n.join(',') === reg.ganhadores.join(',');
  }
  const lista = reg.lista || [];
  if ((await hashLista(lista)) !== reg.hash) return false;
  const total = reg.ganhadores.length + (reg.suplentes || []).length;
  const r = await sortear(lista, total, reg.semente);
  return r.join('\n') === [...reg.ganhadores, ...(reg.suplentes || [])].join('\n');
}

// Link que carrega o registro inteiro, para funcionar mesmo sem servidor.
// Prefixo "z" = comprimido; "j" = texto puro, para navegadores antigos sem CompressionStream.
const para64 = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const de64 = (txt) => Uint8Array.from(atob(txt.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function empacotar(reg) {
  const bytes = enc.encode(JSON.stringify(reg));
  if (typeof CompressionStream === 'undefined') return `j${para64(bytes)}`;
  const fluxo = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return `z${para64(new Uint8Array(await new Response(fluxo).arrayBuffer()))}`;
}

export async function desempacotar(txt) {
  const bytes = de64(txt.slice(1));
  if (txt[0] === 'j') return JSON.parse(new TextDecoder().decode(bytes));
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador é antigo demais para abrir o link. Atualize o navegador.');
  const fluxo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(fluxo).text());
}
