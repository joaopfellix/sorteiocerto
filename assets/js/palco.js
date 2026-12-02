// O palco: contagem, roleta 3D e revelação dourada. Proporção de stories (9:16) para gravar a tela.
// A roleta é desenhada uma vez num canvas e só gira por transform, para ficar leve em qualquer celular.
import { h, plural, rotuloTipo, mostrar } from './dom.js';

const MARCA = '<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><defs><linearGradient id="sc-p" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffb84d"/><stop offset=".45" stop-color="#ff3d8b"/><stop offset="1" stop-color="#9b4dff"/></linearGradient></defs><rect width="32" height="32" rx="9.5" fill="url(#sc-p)"/><path d="M9 16.5l5 5L23.5 11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const FATIAS = 12;
const CORES = ['#f8408f', '#f3e8ff', '#8b5cf6', '#ffe4f0', '#fbbf24', '#ede4ff'];
const CLARAS = new Set(['#f3e8ff', '#ffe4f0', '#fbbf24', '#ede4ff']);
const TROFEU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>';

// Monta a roleta 3D: camadas empilhadas dão a espessura, o disco gira por cima.
export function montarRoda(face) {
  const lados = Array.from({ length: 8 }, (_, i) => h('i', { class: 'lado', style: `transform:translateZ(${-(i + 1) * 3}px)` }));
  const disco = h('div', { class: 'disco' }, face);
  const cubo = h('div', { class: 'cubo' },
    Array.from({ length: 4 }, (_, i) => h('i', { style: `transform:translateZ(${(i + 1) * 3}px)` })),
    h('span', { class: 'tampa', style: 'transform:translateZ(15px)', html: MARCA.replace(/sc-p/g, 'sc-c') }));
  const mesa = h('div', { class: 'mesa' }, lados, disco, h('span', { class: 'lustro' }), cubo, h('span', { class: 'pino' }));
  return { raiz: h('div', { class: 'r3d roleta' }, h('span', { class: 'chao' }), mesa), mesa, disco };
}

// Brilho de partículas: dourado, rosa e roxo, saindo do centro.
function brilho(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const L = canvas.clientWidth, A = canvas.clientHeight;
  canvas.width = L * dpr; canvas.height = A * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cores = ['#fbbf24', '#f8408f', '#8b5cf6', '#ffa63d', '#c4b5fd', '#f9a8d4'];
  const ps = Array.from({ length: 130 }, (_, i) => {
    const ang = Math.random() * Math.PI * 2;
    const v = 2 + Math.random() * 11;
    return { x: L / 2, y: A * 0.5, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 2.5, r: 1.2 + Math.random() * 3.2, c: cores[i % cores.length], fita: i % 4 === 0, g: Math.random() * 6 };
  });
  const ini = performance.now();
  let antes = ini;
  (function quadro(t) {
    const idade = t - ini;
    const passo = Math.min(2.5, (t - antes) / 16.7); antes = t;
    ctx.clearRect(0, 0, L, A);
    if (idade > 3000) return;
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, idade - 1900) / 1100);
    for (const p of ps) {
      p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.16 * passo; p.x += p.vx * passo; p.y += p.vy * passo; p.g += 0.2 * passo;
      ctx.fillStyle = p.c;
      if (p.fita) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.g);
        ctx.fillRect(-p.r * 1.6, -p.r * 0.7, p.r * 3.2, p.r * 1.4 * Math.abs(Math.cos(p.g)) + 0.6); ctx.restore();
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill(); }
    }
    requestAnimationFrame(quadro);
  })(ini);
}

function desenharRoda(nomes) {
  // resolução conforme a tela, para o texto ficar nítido sem pesar em aparelhos simples
  const T = Math.round(Math.min(1500, Math.max(700, Math.min(innerWidth, innerHeight * 0.56) * Math.min(3, devicePixelRatio || 1) * 1.1))), R = T / 2, k = T / 900;
  const c = document.createElement('canvas');
  c.width = T; c.height = T;
  const x = c.getContext('2d');
  const passo = (Math.PI * 2) / nomes.length;
  nomes.forEach((nome, i) => {
    const cor = CORES[i % CORES.length];
    x.beginPath(); x.moveTo(R, R); x.arc(R, R, R, i * passo, (i + 1) * passo); x.closePath();
    x.fillStyle = cor; x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 6 * k; x.stroke();
    x.save();
    x.translate(R, R); x.rotate((i + 0.5) * passo);
    x.fillStyle = CLARAS.has(cor) ? '#3a1d5c' : '#ffffff';
    x.textAlign = 'right'; x.textBaseline = 'middle';
    let tam = 44 * k, txt = String(nome);
    const cabe = R * 0.62;
    do { x.font = `700 ${tam}px Bricolage, Inter, system-ui, sans-serif`; tam -= 2 * k; } while (x.measureText(txt).width > cabe && tam > 24 * k);
    while (x.measureText(txt).width > cabe && txt.length > 4) txt = `${txt.slice(0, -2)}…`;
    x.fillText(txt, R * 0.94, 0);
    x.restore();
  });
  return c;
}

function nomesDaRoda(reg, amostra, alvo) {
  const unicos = amostra ? [...new Set(amostra)].filter((n) => n !== alvo) : null;
  const saida = [];
  for (let i = 0; i < FATIAS - 1; i++) {
    if (unicos) {
      if (!unicos.length) break;
      saida.push(unicos.splice(Math.floor(Math.random() * unicos.length), 1)[0]);
    } else {
      let n, t = 0;
      do { n = String(reg.min + Math.floor(Math.random() * (reg.max - reg.min + 1))); } while ((n === alvo || saida.includes(n)) && t++ < 20);
      if (n !== alvo && !saida.includes(n)) saida.push(n);
    }
  }
  // completa com repetição quando há poucos participantes, sem deixar iguais lado a lado
  const base = saida.slice();
  while (saida.length < 5 && base.length) saida.push(base[saida.length % base.length]);
  const pos = Math.floor(Math.random() * (saida.length + 1));
  saida.splice(pos, 0, alvo);
  return { nomes: saida, pos };
}

export function tocarPalco(reg, amostra) {
  return new Promise((fechar) => {
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meio = h('div', { class: 'meio' });
    const pe = h('div', { class: 'pe' });
    const canvas = h('canvas', { class: 'fx' });
    const luzes = h('div', { class: 'raios' });
    let pulou = false;
    const pular = h('button', { class: 'sair', type: 'button', onclick: () => { pulou = true; } }, 'Pular');
    const quantos = reg.tipo === 'numeros'
      ? `Números de ${reg.min.toLocaleString('pt-BR')} a ${reg.max.toLocaleString('pt-BR')}`
      : plural(reg.pessoas, 'participante', 'participantes');
    const palco = h('div', { class: 'palco', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Sorteio em andamento' },
      h('div', { class: 'quadro' },
        luzes, canvas,
        h('div', { class: 'cab' },
          h('div', { class: 'marca', html: `${MARCA}<span>Sorteio Certo</span>` }),
          h('h2', {}, reg.titulo || rotuloTipo(reg.tipo)),
          h('p', {}, quantos)),
        meio, pe, pular));
    document.body.append(palco);
    document.documentElement.style.overflow = 'hidden';
    pe.append(h('span', { class: 'site' }, 'sorteiocerto.com'));

    const sair = () => {
      palco.remove();
      document.documentElement.style.overflow = '';
      fechar();
    };
    const pausa = async (ms) => { for (let t = 0; t < ms && !pulou; t += 50) await espera(50); };

    (async () => {
      if (!calmo) {
        try { await document.fonts.load('700 40px Bricolage'); } catch { /* segue com a fonte do sistema */ }
        for (const n of [3, 2, 1]) {
          if (pulou) break;
          meio.replaceChildren(h('div', { class: 'conta-reg' }, n));
          await pausa(900);
        }
        const animar = Math.min(reg.ganhadores.length, 5);
        for (let i = 0; i < animar && !pulou; i++) {
          const alvo = mostrar(reg, reg.ganhadores[i]);
          const { nomes, pos } = nomesDaRoda(reg, amostra, alvo);
          const { raiz, mesa, disco } = montarRoda(desenharRoda(nomes));
          luzes.classList.remove('on');
          meio.replaceChildren(raiz);
          const fatia = 360 / nomes.length;
          const folga = (Math.random() - 0.5) * fatia * 0.6;
          const voltas = i === 0 ? 6 : 4;
          const fim = 360 * voltas + 270 - (pos + 0.5) * fatia + folga;
          const dur = i === 0 ? 6000 : 4000;
          const curva = 'cubic-bezier(.16,.72,.12,1)';
          if (disco.animate) {
            // a "câmera" sobe enquanto a roleta desacelera, e termina quase de frente para o nome
            mesa.animate([{ transform: 'rotateX(60deg)' }, { transform: 'rotateX(40deg)', offset: 0.8 }, { transform: 'rotateX(22deg)' }], { duration: dur + 500, easing: 'ease-in-out', fill: 'forwards' });
            const anim = disco.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${fim}deg)` }], { duration: dur, easing: curva, fill: 'forwards' });
            await Promise.race([anim.finished.catch(() => {}), pausa(dur + 150)]);
          } else {
            disco.style.transition = `transform ${dur}ms ${curva}`;
            disco.getBoundingClientRect(); disco.style.transform = `rotate(${fim}deg)`;
            await pausa(dur + 100);
          }
          if (pulou) break;
          await pausa(900);
          if (pulou) break;
          const coment = reg.comentarios?.[reg.ganhadores[i]];
          luzes.classList.add('on');
          meio.replaceChildren(h('div', { class: 'rev cartaz' },
            h('div', { class: 'trofeu', html: TROFEU }),
            h('span', { class: 'qual' }, reg.tipo === 'numeros'
              ? (reg.ganhadores.length > 1 ? `Número ${i + 1} de ${reg.ganhadores.length}` : 'Número sorteado')
              : (reg.ganhadores.length > 1 ? `Ganhador(a) ${i + 1} de ${reg.ganhadores.length}` : 'Ganhador(a)')),
            h('div', { class: 'quem', style: `font-size:${Math.max(18, Math.min(50, (Math.min(innerWidth, innerHeight * 9 / 16) - 90) / (alvo.length * 0.6)))}px;${alvo.length <= 30 ? 'white-space:nowrap' : ''}` }, alvo),
            coment && h('p', { class: 'disse' }, `“${coment}”`)));
          brilho(canvas);
          await pausa(reg.ganhadores.length > 1 ? 2800 : 2400);
        }
      }
      // fechamento: todos os sorteados numa tela só, boa para o print
      pular.remove();
      luzes.classList.add('on');
      const muitos = reg.ganhadores.length > 5;
      meio.replaceChildren(h('div', { class: `fim${muitos ? ' muitos' : ''}` },
        h('span', { class: 'rev' }, h('span', { class: 'qual' }, reg.tipo === 'numeros' ? 'Resultado' : (reg.ganhadores.length > 1 ? 'Ganhadores' : 'Ganhador(a)'))),
        h('ol', {}, reg.ganhadores.slice(0, 10).map((g, i) => h('li', {}, h('i', {}, i + 1), mostrar(reg, g)))),
        reg.ganhadores.length > 10 && h('p', { class: 'sups' }, `e mais ${reg.ganhadores.length - 10} no resultado completo`),
        reg.suplentes?.length ? h('p', { class: 'sups' }, `Suplentes: ${reg.suplentes.map((x) => mostrar(reg, x)).join(', ')}`) : null));
      if (!calmo && reg.ganhadores.length > 1) brilho(canvas);
      pe.prepend(h('button', { class: 'btn pri', type: 'button', onclick: sair }, 'Ver resultado e certificado'));
      pe.querySelector('button').focus();
    })();
  });
}
