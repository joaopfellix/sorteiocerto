// O palco: contagem, roleta de nomes e revelação. Proporção de stories (9:16) para gravar a tela.
import { h, plural, rotuloTipo, mostrar } from './dom.js';

const MARCA = '<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#35e088"/><path d="M9 16.5l5 5L23.5 11" fill="none" stroke="#04140b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const LINHA = 64;

function confete(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const L = canvas.clientWidth, A = canvas.clientHeight;
  canvas.width = L * dpr; canvas.height = A * dpr;
  ctx.scale(dpr, dpr);
  const cores = ['#35e088', '#ffcf4d', '#eef2ee', '#1fa864'];
  const ps = Array.from({ length: 110 }, (_, i) => {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const v = 7 + Math.random() * 11;
    return { x: L / 2, y: A * 0.52, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: 0.28 + Math.random() * 0.12, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, w: 5 + Math.random() * 6, h: 8 + Math.random() * 8, c: cores[i % cores.length] };
  });
  const ini = performance.now();
  (function quadro(t) {
    const idade = t - ini;
    ctx.clearRect(0, 0, L, A);
    if (idade > 2600) return;
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, idade - 1700) / 900);
    for (const p of ps) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
      ctx.restore();
    }
    requestAnimationFrame(quadro);
  })(ini);
}

function nomesDaFita(reg, amostra, alvo, tamanho) {
  const sorteia = () => {
    if (amostra) return amostra[Math.floor(Math.random() * amostra.length)];
    return String(reg.min + Math.floor(Math.random() * (reg.max - reg.min + 1)));
  };
  const fita = [];
  for (let i = 0; i < tamanho; i++) {
    let n = sorteia();
    // evita o mesmo nome duas vezes seguidas e ao lado do alvo, quando a lista permite
    for (let t = 0; t < 6 && (n === fita[i - 1] || (Math.abs(i - (tamanho - 3)) === 1 && n === alvo)); t++) n = sorteia();
    fita.push(n);
  }
  fita[tamanho - 3] = alvo; // o alvo para na linha do meio (2 linhas abaixo dele ficam visíveis)
  return fita;
}

export function tocarPalco(reg, amostra) {
  return new Promise((fechar) => {
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meio = h('div', { class: 'meio' });
    const pe = h('div', { class: 'pe' });
    const canvas = h('canvas');
    let pulou = false;
    const pular = h('button', { class: 'sair', type: 'button', onclick: () => { pulou = true; } }, 'Pular');
    const quantos = reg.tipo === 'numeros'
      ? `Números de ${reg.min.toLocaleString('pt-BR')} a ${reg.max.toLocaleString('pt-BR')}`
      : plural(reg.pessoas, 'participante', 'participantes');
    const palco = h('div', { class: 'palco', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Sorteio em andamento' },
      h('div', { class: 'quadro' },
        canvas,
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
        for (const n of [3, 2, 1]) {
          if (pulou) break;
          meio.replaceChildren(h('div', { class: 'conta-reg' }, n));
          await pausa(900);
        }
        const animar = Math.min(reg.ganhadores.length, 5);
        for (let i = 0; i < animar && !pulou; i++) {
          const alvo = mostrar(reg, reg.ganhadores[i]);
          const tam = i === 0 ? 46 : 30;
          const fita = h('div', { class: 'fita' }, nomesDaFita(reg, amostra, alvo, tam).map((n) => h('div', {}, n)));
          meio.replaceChildren(h('div', { class: 'roleta' }, fita, h('div', { class: 'mira' })));
          const dur = i === 0 ? 4600 : 3000;
          const fim = -(tam - 5) * LINHA;
          const anim = fita.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${fim}px)` }], { duration: dur, easing: 'cubic-bezier(.12,.72,.14,1)', fill: 'forwards' });
          await Promise.race([anim.finished, pausa(dur + 100)]);
          if (pulou) break;
          fita.children[tam - 3].style.color = 'var(--text)';
          await pausa(450);
          if (pulou) break;
          const coment = reg.comentarios?.[reg.ganhadores[i]];
          meio.replaceChildren(h('div', { class: 'rev' },
            h('span', { class: 'qual' }, reg.tipo === 'numeros'
              ? (reg.ganhadores.length > 1 ? `Número ${i + 1} de ${reg.ganhadores.length}` : 'Número sorteado')
              : (reg.ganhadores.length > 1 ? `Ganhador(a) ${i + 1} de ${reg.ganhadores.length}` : 'Ganhador(a)')),
            h('div', { class: 'quem' }, alvo),
            coment && h('p', { class: 'disse' }, `“${coment}”`)));
          confete(canvas);
          await pausa(reg.ganhadores.length > 1 ? 2600 : 2200);
        }
      }
      // fechamento: todos os sorteados numa tela só, boa para o print
      pular.remove();
      const muitos = reg.ganhadores.length > 5;
      meio.replaceChildren(h('div', { class: `fim${muitos ? ' muitos' : ''}` },
        h('span', { class: 'rev' }, h('span', { class: 'qual' }, reg.tipo === 'numeros' ? 'Resultado' : (reg.ganhadores.length > 1 ? 'Ganhadores' : 'Ganhador(a)'))),
        h('ol', {}, reg.ganhadores.slice(0, 10).map((g, i) => h('li', {}, h('i', {}, i + 1), mostrar(reg, g)))),
        reg.ganhadores.length > 10 && h('p', { class: 'sups' }, `e mais ${reg.ganhadores.length - 10} no resultado completo`),
        reg.suplentes?.length ? h('p', { class: 'sups' }, `Suplentes: ${reg.suplentes.map((x) => mostrar(reg, x)).join(', ')}`) : null));
      if (!calmo && reg.ganhadores.length > 1) confete(canvas);
      pe.prepend(h('button', { class: 'btn pri', type: 'button', onclick: sair }, 'Ver resultado e certificado'));
      pe.querySelector('button').focus();
    })();
  });
}
