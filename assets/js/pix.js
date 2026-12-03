// Pagamento por Pix dentro do site: mostra o QR e o código, espera a confirmação e guarda o passe Pro.
// O passe é assinado pelo servidor (ECDSA P-256); aqui só conferimos a assinatura com a chave pública.
import { CONFIG } from './config.js';
import { contar } from './contar.js';
import { h, ICONE } from './dom.js';

const GUARDA = 'sc_passe';
const PENDENTE = 'sc_pix_pendente';
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// Devolve os dados do passe se a assinatura confere. "em" é o instante (ms) em que ele precisa estar valendo.
export async function conferirPasse(passe, em = Date.now(), antes = 60000) {
  try {
    const [dados, assinatura] = String(passe).split('.');
    const chave = await crypto.subtle.importKey('jwk', CONFIG.chavePasse, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, chave, b64u(assinatura), new TextEncoder().encode(dados));
    if (!ok) return null;
    const d = JSON.parse(new TextDecoder().decode(b64u(dados)));
    return d.exp * 1000 > em && d.ini * 1000 <= em + antes ? d : null;
  } catch { return null; }
}

// Um sorteio é Pro quando leva um passe verdadeiro, pago até 24 horas depois dele ou ainda valendo na hora dele.
export const sorteioPro = async (reg) => !!(CONFIG.pagamentoAtivo && reg.passe && await conferirPasse(reg.passe, Date.parse(reg.quando), 86400000));

export async function passeAtivo() {
  let p = null;
  try { p = localStorage.getItem(GUARDA); } catch { /* navegação privada */ }
  if (!p) return null;
  const d = await conferirPasse(p);
  if (!d) { try { localStorage.removeItem(GUARDA); } catch { /* segue */ } return null; }
  return { passe: p, ate: new Date(d.exp * 1000) };
}

const api = (caminho, opcoes) => fetch(`${CONFIG.apiPix}/${caminho}`, opcoes).then(async (r) => ({ ok: r.ok, status: r.status, corpo: await r.json().catch(() => ({})) }));
const hora = (d) => d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

async function desenharQR(canvas, texto) {
  if (!window.qrcode) {
    await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = '/assets/vendor/qrcode.js'; s.onload = ok; s.onerror = erro; document.head.append(s); });
  }
  const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
  const n = q.getModuleCount(), borda = 3, px = Math.max(3, Math.floor(660 / (n + borda * 2)));
  canvas.width = canvas.height = (n + borda * 2) * px;
  const x = canvas.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, canvas.width, canvas.height);
  x.fillStyle = '#2b1840';
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (q.isDark(l, c)) x.fillRect((c + borda) * px, (l + borda) * px, px, px);
}

const MOTIVOS = {
  limite: `Seu sorteio passou de ${CONFIG.limiteGratis} participantes.`,
  certificado: 'O certificado em PDF faz parte do Pro.',
  planos: 'Sorteios sem limite de participantes e certificado em PDF.',
};

// Abre a janela de pagamento. Resolve com o passe (texto) quando o Pix é aprovado, ou null se a pessoa fechar.
export function pedirPro(motivo = 'planos') {
  contar('oferta', { motivo });
  return new Promise((resolver) => {
    let vivo = true, relogio = null;
    const corpo = h('div', { class: 'pix-corpo' });
    const fechar = (valor) => {
      vivo = false; clearTimeout(relogio);
      fundo.remove(); document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', tecla);
      resolver(valor);
    };
    const tecla = (e) => { if (e.key === 'Escape') fechar(null); };
    const fundo = h('div', { class: 'pix-fundo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pagamento por Pix' },
      h('div', { class: 'pix-janela' },
        h('button', { class: 'pix-x', type: 'button', 'aria-label': 'Fechar', onclick: () => fechar(null) }, '×'),
        corpo));
    fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(null); });
    document.addEventListener('keydown', tecla);
    document.body.append(fundo);
    document.documentElement.style.overflow = 'hidden';

    const erro = (texto, tentar) => corpo.replaceChildren(
      h('h2', {}, 'Não deu para gerar o Pix'),
      h('p', { class: 'pix-sub' }, texto),
      h('button', { class: 'btn pri', type: 'button', onclick: tentar }, 'Tentar de novo'));

    const aprovado = (passe, ate) => {
      try { localStorage.setItem(GUARDA, passe); localStorage.removeItem(PENDENTE); } catch { /* segue sem guardar */ }
      const seguir = () => fechar(passe);
      corpo.replaceChildren(
        h('div', { class: 'pix-ok', html: ICONE.check }),
        h('h2', {}, 'Pagamento aprovado'),
        h('p', { class: 'pix-sub' }, `Tudo liberado até ${hora(ate)}. Pode fazer quantos sorteios quiser nesse período.`),
        h('button', { class: 'btn pri', type: 'button', onclick: seguir }, 'Continuar'));
      corpo.querySelector('button').focus();
      relogio = setTimeout(() => { if (vivo) seguir(); }, 2600);
    };

    const acompanhar = (id, estado) => {
      const olhar = async () => {
        if (!vivo) return;
        try {
          const r = await api(`status?id=${encodeURIComponent(id)}`);
          if (!vivo) return;
          if (r.corpo.pago && r.corpo.passe) {
            const d = await conferirPasse(r.corpo.passe);
            if (d) { aprovado(r.corpo.passe, new Date(d.exp * 1000)); return; }
          }
          if (r.corpo.expirado) { try { localStorage.removeItem(PENDENTE); } catch { /* segue */ } erro('Este código Pix venceu. Gere um novo.', () => criar()); return; }
        } catch { /* sem internet por um instante: tenta de novo */ }
        relogio = setTimeout(olhar, 3000);
      };
      estado.textContent = 'Aguardando o pagamento…';
      relogio = setTimeout(olhar, 2500);
    };

    const mostrarPix = async (id, codigo) => {
      const canvas = h('canvas', { class: 'pix-qr', 'aria-label': 'QR Code do Pix' });
      const campo = h('textarea', { class: 'pix-cod', readonly: true, rows: 3, 'aria-label': 'Código Pix copia e cola' }, codigo);
      const estado = h('span', {});
      const copiar = h('button', { class: 'btn pri', type: 'button', onclick: async () => {
        try { await navigator.clipboard.writeText(codigo); } catch { campo.select(); document.execCommand('copy'); }
        copiar.textContent = 'Código copiado'; setTimeout(() => { copiar.textContent = 'Copiar código Pix'; }, 2200);
      } }, 'Copiar código Pix');
      corpo.replaceChildren(
        h('h2', {}, `Pague R$ ${CONFIG.precoPro} no Pix`),
        h('p', { class: 'pix-sub' }, 'Abra o app do seu banco, escolha Pix e leia o QR Code ou cole o código. A liberação é automática.'),
        canvas, campo, copiar,
        h('p', { class: 'pix-espera' }, h('i', {}), estado));
      try { await desenharQR(canvas, codigo); } catch { canvas.remove(); }
      acompanhar(id, estado);
    };

    const pedirDados = (campos) => {
      const quer = (n) => campos.some((c) => c.includes(n));
      const nome = h('input', { type: 'text', autocomplete: 'name', placeholder: 'Nome completo' });
      const cpf = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: 'CPF (só números)', maxlength: 14 });
      const email = h('input', { type: 'email', autocomplete: 'email', placeholder: 'E-mail' });
      const fone = h('input', { type: 'tel', autocomplete: 'tel', placeholder: 'Celular com DDD' });
      const msg = h('p', { class: 'pix-erro' });
      const form = h('form', { class: 'pix-form', onsubmit: (e) => {
        e.preventDefault();
        const d = { name: nome.value.trim(), cpf: cpf.value.replace(/\D/g, ''), email: email.value.trim(), phone: fone.value.replace(/\D/g, '') };
        if (quer('cpf') && d.cpf.length !== 11) { msg.textContent = 'Confira o CPF: são 11 números.'; return; }
        if (quer('name') && d.name.length < 3) { msg.textContent = 'Digite o nome completo.'; return; }
        criar(d);
      } },
      quer('name') && h('label', { class: 'campo' }, h('span', {}, 'Nome'), nome),
      quer('cpf') && h('label', { class: 'campo' }, h('span', {}, 'CPF'), cpf),
      quer('email') && h('label', { class: 'campo' }, h('span', {}, 'E-mail'), email),
      quer('phone') && h('label', { class: 'campo' }, h('span', {}, 'Celular'), fone),
      msg,
      h('button', { class: 'btn pri', type: 'submit' }, 'Gerar o Pix'));
      corpo.replaceChildren(
        h('h2', {}, 'Dados para o Pix'),
        h('p', { class: 'pix-sub' }, 'O banco exige estes dados de quem paga. Eles são usados só para gerar a cobrança.'),
        form);
      form.querySelector('input')?.focus();
    };

    async function criar(cliente) {
      corpo.replaceChildren(h('p', { class: 'pix-espera so' }, h('i', {}), h('span', {}, 'Gerando o seu Pix…')));
      try {
        const r = await api('criar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cliente ? { cliente } : {}) });
        if (!vivo) return;
        if (r.ok && r.corpo.id && r.corpo.pix) {
          try { localStorage.setItem(PENDENTE, JSON.stringify({ id: r.corpo.id, pix: r.corpo.pix, t: Date.now() })); } catch { /* segue */ }
          await mostrarPix(r.corpo.id, r.corpo.pix);
        } else if (r.corpo.erro === 'dados' && !cliente) pedirDados(r.corpo.campos || ['name', 'cpf']);
        else if (r.corpo.erro === 'dados') erro('O banco recusou os dados informados. Confira e tente de novo.', () => pedirDados(r.corpo.campos || ['name', 'cpf']));
        else if (r.status === 429) erro('Muitas tentativas seguidas. Espere alguns minutos e tente de novo.', () => criar(cliente));
        else erro('O serviço de pagamento não respondeu. Nada foi cobrado.', () => criar(cliente));
      } catch {
        if (vivo) erro('Sem conexão com o serviço de pagamento. Nada foi cobrado.', () => criar(cliente));
      }
    }

    // se a pessoa fechou a janela com um Pix ainda válido, mostra o mesmo código em vez de gerar outro
    let pend = null;
    try { pend = JSON.parse(localStorage.getItem(PENDENTE) || 'null'); } catch { /* segue */ }
    const li = (t) => h('li', { html: `${ICONE.check}<span>${t}</span>` });
    corpo.replaceChildren(
      h('span', { class: 'pix-tag' }, 'Sorteio Certo Pro'),
      h('h2', {}, `Libere tudo por R$ ${CONFIG.precoPro}`),
      h('p', { class: 'pix-sub' }, MOTIVOS[motivo] || MOTIVOS.planos),
      h('ul', { class: 'pix-lista' }, li('Participantes ilimitados'), li('Resultado limpo, sem anúncio'), li('Certificado em PDF com QR de conferência'), li('Vale por 24 horas, para quantos sorteios quiser'), li('Pix sem cadastro, liberado na hora')),
      h('button', { class: 'btn pri', type: 'button', onclick: () => (pend && Date.now() - pend.t < 25 * 60000 ? mostrarPix(pend.id, pend.pix) : criar()) }, 'Pagar com Pix'),
      h('p', { class: 'pix-nota' }, 'Pagamento único. Não é assinatura.'));
    corpo.querySelector('button').focus();
  });
}

// Garante o Pro: usa o passe guardado ou abre o pagamento. Devolve o passe ou null.
export async function garantirPro(motivo) {
  const ativo = await passeAtivo();
  return ativo ? ativo.passe : pedirPro(motivo);
}
