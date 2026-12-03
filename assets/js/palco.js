// O palco: contagem, roleta 3D e revelação dourada. Proporção de stories (9:16) para gravar a tela.
// A roleta é desenhada uma vez num canvas e só gira por transform, para ficar leve em qualquer celular.
import { h, plural, rotuloTipo, mostrar } from './dom.js';

const MARCA = '<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><defs><linearGradient id="sc-p" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffb84d"/><stop offset=".45" stop-color="#ff3d8b"/><stop offset="1" stop-color="#9b4dff"/></linearGradient></defs><rect width="32" height="32" rx="9.5" fill="url(#sc-p)"/><path d="M9 16.5l5 5L23.5 11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const FATIAS = 12;
const POSE = 'rotateY(-26deg) rotateX(6deg)'; // roleta em pé, vista de lado durante o giro
const CORES = ['#ffd6e7', '#fffafd', '#e4d7fd', '#ffe6cc', '#fffafd', '#f4ecff']; // pastel do site: rosa, lilás e pêssego
const TROFEU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>';

// Monta a roleta 3D em pé: camadas empilhadas dão a espessura, luzes fixas no aro e o disco girando.
export function montarRoda(face) {
  const lados = Array.from({ length: 10 }, (_, i) => h('i', { class: 'lado', style: `transform:translateZ(${-(i + 1) * 3}px)` }));
  const disco = h('div', { class: 'disco' }, face);
  const cubo = h('div', { class: 'cubo' },
    Array.from({ length: 4 }, (_, i) => h('i', { style: `transform:translateZ(${(i + 1) * 3}px)` })),
    h('span', { class: 'tampa', style: 'transform:translateZ(15px)', html: MARCA.replace(/sc-p/g, 'sc-c') }));
  const pino = h('span', { class: 'pino' });
  const foco = h('span', { class: 'foco' });
  const luzes = Array.from({ length: 16 }, (_, i) => h('b', { class: 'luz', style: `transform:rotate(${i * 22.5 + 11.25}deg) translateY(-2215%) translateZ(2px)` }));
  const mesa = h('div', { class: 'mesa' }, lados, h('i', { class: 'aro' }), disco, luzes, foco, h('span', { class: 'lustro' }), cubo, pino);
  return { raiz: h('div', { class: 'r3d roleta' }, h('span', { class: 'chao' }), mesa), mesa, disco, pino, foco };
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
    x.fillStyle = '#43245f';
    x.textAlign = 'right'; x.textBaseline = 'middle';
    let tam = 44 * k, txt = String(nome);
    const cabe = R * 0.57;
    do { x.font = `700 ${tam}px Bricolage, Inter, system-ui, sans-serif`; tam -= 2 * k; } while (x.measureText(txt).width > cabe && tam > 24 * k);
    while (x.measureText(txt).width > cabe && txt.length > 4) txt = `${txt.slice(0, -2)}…`;
    x.fillText(txt, R * 0.85, 0);
    x.restore();
  });
  // pinos rosa em cada divisão: é neles que a palheta bate
  nomes.forEach((_, i) => {
    const a = i * passo, px = R + Math.cos(a) * R * 0.955, py = R + Math.sin(a) * R * 0.955;
    x.beginPath(); x.arc(px, py + 2 * k, 11 * k, 0, 6.3); x.fillStyle = 'rgba(60,20,90,.28)'; x.fill();
    x.beginPath(); x.arc(px, py, 11 * k, 0, 6.3); x.fillStyle = '#f8408f'; x.fill();
    x.beginPath(); x.arc(px - 3 * k, py - 3 * k, 4.5 * k, 0, 6.3); x.fillStyle = '#ffd0e4'; x.fill();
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
          const { raiz, mesa, disco, pino, foco } = montarRoda(desenharRoda(nomes));
          luzes.classList.remove('on');
          meio.replaceChildren(raiz);
          const fatia = 360 / nomes.length;
          const folga = (Math.random() - 0.5) * fatia * 0.6;
          const voltas = i === 0 ? 7 : 5;
          const fim = 360 * voltas + 270 - (pos + 0.5) * fatia + folga;
          const dur = i === 0 ? 7200 : 4800;
          const curva = 'cubic-bezier(.11,.62,.09,1)';
          const RECUO = -16;
          foco.style.background = `conic-gradient(from ${folga - fatia / 2}deg,rgba(248,64,143,.3) 0 ${fatia}deg,rgba(255,255,255,.7) 0)`;
          if (disco.animate) {
            // 1) a roleta entra e fica parada num ângulo fixo: nada de câmera balançando durante o giro
            mesa.animate([{ transform: 'rotateY(-78deg) rotateX(6deg) scale(.7)' }, { transform: `${POSE} scale(1.04)`, offset: 0.7 }, { transform: `${POSE} scale(1)` }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
            await pausa(520);
            // 2) puxa para trás, como a mão pegando impulso
            disco.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${RECUO}deg)` }], { duration: 430, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'forwards' });
            await pausa(430);
            // 3) solta: dispara rápido e vai perdendo força bem devagar, com a palheta batendo em cada pino
            const anim = disco.animate([{ transform: `rotate(${RECUO}deg)` }, { transform: `rotate(${fim}deg)` }], { duration: dur, easing: curva, fill: 'forwards' });
            let vivo = true, antes = performance.now(), angAntes = RECUO, casa = Math.floor((RECUO + 90) / fatia), k = 0;
            (function bate(t) {
              if (!vivo && Math.abs(k) < 0.3) { pino.style.setProperty('--k', '0deg'); return; }
              const dt = Math.max(1, t - antes); antes = t;
              let prog = 1;
              try { const p = anim.effect.getComputedTiming().progress; if (p != null) prog = p; } catch { vivo = false; }
              const ang = RECUO + (fim - RECUO) * prog;
              const agora = Math.floor((ang + 90) / fatia);
              if (agora !== casa) { casa = agora; k = -Math.min(34, 9 + ((ang - angAntes) / dt) * 46); }
              else k *= Math.exp(-dt / 85);
              angAntes = ang;
              pino.style.setProperty('--k', `${k.toFixed(1)}deg`);
              requestAnimationFrame(bate);
            })(antes);
            await Promise.race([anim.finished.catch(() => {}), pausa(dur + 150)]);
            vivo = false;
            if (pulou) break;
            // 4) parou: a fatia sorteada acende e a roleta vira de frente para quem assiste
            await pausa(260);
            foco.classList.add('on');
            mesa.animate([{ transform: `${POSE} scale(1)` }, { transform: 'rotateY(0deg) rotateX(0deg) scale(1.05)' }], { duration: 750, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
          } else {
            disco.style.transition = `transform ${dur}ms ${curva}`;
            disco.getBoundingClientRect(); disco.style.transform = `rotate(${fim}deg)`;
            await pausa(dur + 100);
            foco.classList.add('on');
          }
          if (pulou) break;
          await pausa(1500);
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
      meio.classList.add('rola');
      meio.replaceChildren(h('div', { class: `fim${muitos ? ' muitos' : ''}` },
        h('span', { class: 'rev' }, h('span', { class: 'qual' }, reg.tipo === 'numeros' ? 'Resultado' : (reg.ganhadores.length > 1 ? 'Ganhadores' : 'Ganhador(a)'))),
        h('ol', {}, reg.ganhadores.slice(0, 10).map((g, i) => h('li', {}, h('i', {}, i + 1), h('span', {}, mostrar(reg, g))))),
        reg.ganhadores.length > 10 && h('p', { class: 'sups' }, `e mais ${reg.ganhadores.length - 10} no resultado completo`),
        reg.suplentes?.length ? h('p', { class: 'sups' }, `Suplentes: ${reg.suplentes.map((x) => mostrar(reg, x)).join(', ')}`) : null,
        reg.plano !== 'pro' && h('a', { class: 'feito', href: 'https://mydevhub.club', target: '_blank', rel: 'noopener' }, h('span', {}, h('small', {}, 'Precisa de um site ou sistema?'), h('b', {}, 'mydevhub.club')), h('i', { 'aria-hidden': 'true' }, '→'))));
      if (!calmo && reg.ganhadores.length > 1) brilho(canvas);
      pe.prepend(h('button', { class: 'btn pri', type: 'button', onclick: sair }, 'Ver resultado e certificado'));
      pe.querySelector('button').focus();
    })();
  });
}
