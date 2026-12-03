// Arquivos que o organizador baixa: imagem 1080x1920 para stories e certificado em PDF.
// Só é carregado quando alguém clica em baixar.
import { dataBR, rotuloTipo, mostrar, plural } from './dom.js';
import { regrasEmTexto } from './resultado-ui.js';

const OURO = '#fbbf24', OURO_TXT = '#b06a00', FUNDO = '#fff9fc', TEXTO = '#2b1840', CINZA = '#75648c';

function carregar(src) {
  return new Promise((ok, erro) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = erro;
    document.head.append(s);
  });
}

function quebrar(ctx, texto, largura) {
  const linhas = [];
  let atual = '';
  for (const p of texto.split(/\s+/)) {
    const tenta = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(tenta).width <= largura || !atual) atual = tenta;
    else { linhas.push(atual); atual = p; }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

// Diminui a fonte até o texto caber numa linha.
function caber(ctx, texto, largura, tamanho, minimo, fonte) {
  let t = tamanho;
  do { ctx.font = fonte.replace('%', t); t -= 2; } while (ctx.measureText(texto).width > largura && t >= minimo);
  return t + 2;
}

// Corta com reticências o texto que não cabe na largura, na fonte já definida no contexto.
function encurtar(ctx, texto, largura) {
  if (ctx.measureText(texto).width <= largura) return texto;
  const letras = Array.from(texto);
  while (letras.length > 1 && ctx.measureText(`${letras.join('')}…`).width > largura) letras.pop();
  return `${letras.join('').trimEnd()}…`;
}

function arredondado(ctx, x, y, w, a, r) {
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(x, y, w, a, r); return; }
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + a, r); ctx.arcTo(x + w, y + a, x, y + a, r);
  ctx.arcTo(x, y + a, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export async function imagemStories(reg) {
  await document.fonts.load('800 80px Bricolage');
  await document.fonts.load('500 30px Inter');
  const L = 1080, A = 1920, M = 90;
  const c = document.createElement('canvas');
  c.width = L; c.height = A;
  const x = c.getContext('2d');
  x.fillStyle = FUNDO; x.fillRect(0, 0, L, A);
  const mancha = (cx, cy, r, cor) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, cor); g.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)'));
    x.fillStyle = g; x.fillRect(0, 0, L, A);
  };
  mancha(L, 0, 1000, 'rgba(167,139,250,.55)');
  mancha(0, 120, 900, 'rgba(249,168,212,.60)');
  mancha(L / 2, A, 950, 'rgba(253,224,138,.60)');
  const marca = x.createLinearGradient(M, 314, M + 64, 250);
  marca.addColorStop(0, '#ffa63d'); marca.addColorStop(0.45, '#f8408f'); marca.addColorStop(1, '#8b5cf6');

  // marca
  x.fillStyle = marca; arredondado(x, M, 250, 64, 64, 19); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 7.5; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(M + 18, 283); x.lineTo(M + 28, 293); x.lineTo(M + 47, 272); x.stroke();
  x.fillStyle = TEXTO; x.font = '700 40px Bricolage'; x.textBaseline = 'middle';
  x.fillText('Sorteio Certo', M + 84, 284);

  // título
  x.textBaseline = 'alphabetic';
  x.font = '700 62px Bricolage';
  let y = 440;
  for (const l of quebrar(x, reg.titulo || rotuloTipo(reg.tipo), L - 2 * M).slice(0, 3)) { x.fillText(l, M, y); y += 72; }
  x.fillStyle = CINZA; x.font = '500 32px Inter';
  x.fillText(`${dataBR(reg.quando)}  ·  ${reg.tipo === 'numeros' ? `números de ${reg.min} a ${reg.max}` : plural(reg.pessoas, 'participante', 'participantes')}`, M, y + 6);
  y += 100;

  // selo
  const rot = reg.tipo === 'numeros' ? 'RESULTADO' : (reg.ganhadores.length > 1 ? 'GANHADORES' : 'GANHADOR(A)');
  x.font = '700 30px Inter';
  const lr = x.measureText(rot).width + 56;
  x.fillStyle = OURO; arredondado(x, M, y, lr, 60, 30); x.fill();
  x.fillStyle = '#4a2c00'; x.textBaseline = 'middle'; x.fillText(rot, M + 28, y + 31);
  x.textBaseline = 'alphabetic';
  y += 110;

  // nomes
  const nomes = reg.ganhadores.slice(0, 8).map((n) => mostrar(reg, n));
  if (nomes.length === 1) {
    const t = caber(x, nomes[0], L - 2 * M - 100, 116, 50, '800 %px Bricolage');
    const com0 = reg.comentarios?.[reg.ganhadores[0]];
    x.shadowColor = 'rgba(139,92,246,.20)'; x.shadowBlur = 50; x.shadowOffsetY = 18;
    x.fillStyle = '#ffffff'; arredondado(x, M, y - 30, L - 2 * M, t + 110 + (com0 ? 190 : 0), 40); x.fill();
    x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
    y += 30; x.font = `800 ${t}px Bricolage`;
    x.fillStyle = TEXTO; x.fillText(encurtar(x, nomes[0], L - 2 * M - 100), M + 50, y + t * 0.8);
    y += t + 50;
    const com = reg.comentarios?.[reg.ganhadores[0]];
    if (com) {
      x.fillStyle = CINZA; x.font = '500 38px Inter';
      for (const l of quebrar(x, `“${com}”`, L - 2 * M - 100).slice(0, 3)) { x.fillText(l, M + 50, y + 30); y += 54; }
    }
  } else {
    const alt = nomes.length > 5 ? 96 : 122;
    nomes.forEach((n, i) => {
      x.shadowColor = 'rgba(139,92,246,.18)'; x.shadowBlur = 40; x.shadowOffsetY = 14;
      x.fillStyle = '#ffffff'; arredondado(x, M, y, L - 2 * M, alt - 18, 28); x.fill();
      x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
      x.fillStyle = OURO; x.beginPath(); x.arc(M + 56, y + (alt - 18) / 2, 28, 0, 7); x.fill();
      x.fillStyle = '#4a2c00'; x.font = '800 30px Bricolage'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(i + 1, M + 56, y + (alt - 18) / 2 + 2);
      x.textAlign = 'left'; x.fillStyle = TEXTO;
      caber(x, n, L - 2 * M - 140, nomes.length > 5 ? 44 : 54, 26, '700 %px Bricolage');
      x.fillText(encurtar(x, n, L - 2 * M - 140), M + 108, y + (alt - 18) / 2 + 2);
      x.textBaseline = 'alphabetic';
      y += alt;
    });
    if (reg.ganhadores.length > 8) { x.fillStyle = CINZA; x.font = '500 30px Inter'; x.fillText(`e mais ${reg.ganhadores.length - 8} no resultado completo`, M, y + 30); }
  }

  // rodapé
  x.fillStyle = '#fff4d6'; arredondado(x, M, A - 420, 418, 62, 31); x.fill();
  x.strokeStyle = OURO_TXT; x.lineWidth = 6; x.beginPath(); x.moveTo(M + 26, A - 388); x.lineTo(M + 36, A - 378); x.lineTo(M + 54, A - 399); x.stroke();
  x.fillStyle = OURO_TXT; x.font = '600 30px Inter'; x.textBaseline = 'middle'; x.fillText('Sorteio auditável', M + 74, A - 388);
  x.textBaseline = 'alphabetic';
  x.fillStyle = CINZA; x.font = '500 26px Inter';
  x.fillText(`Código de conferência: ${(reg.hash || reg.semente).slice(0, 16)}`, M, A - 310);
  x.fillStyle = TEXTO; x.font = '700 40px Bricolage'; x.fillText('sorteiocerto.com', M, A - 250);
  if (reg.plano !== 'pro') { x.fillStyle = CINZA; x.font = '500 26px Inter'; x.fillText('Sites e sistemas para o seu negócio: mydevhub.club', M, A - 204); }
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

// jsPDF usa fontes padrão (Latin-1): tira emoji e afins para não virar símbolo estranho.
const limpo = (t) => String(t).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x20-\x7e\xa0-\xff]/g, '').replace(/\s+/g, ' ').trim();

export async function certificadoPDF(reg, link) {
  await carregar('/assets/vendor/jspdf.umd.min.js');
  const { jsPDF } = window.jspdf;
  const d = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = 210, M = 20;
  const cinza = [117, 100, 140], preto = [43, 24, 64];

  d.setFillColor(252, 240, 248); d.rect(0, 0, L, 46, 'F');
  d.setFillColor(255, 166, 61); d.rect(0, 46, L / 3, 1.4, 'F'); d.setFillColor(248, 64, 143); d.rect(L / 3, 46, L / 3, 1.4, 'F'); d.setFillColor(139, 92, 246); d.rect(2 * L / 3, 46, L / 3 + 1, 1.4, 'F');
  d.setFillColor(248, 64, 143); d.roundedRect(M, 15, 13, 13, 3.6, 3.6, 'F');
  d.setDrawColor(255, 255, 255); d.setLineWidth(1.5); d.setLineCap('round'); d.setLineJoin('round');
  d.lines([[2.1, 2.2], [3.9, -4.4]], M + 3.6, 21.8, [1, 1], 'S', false);
  d.setTextColor(43, 24, 64); d.setFont('helvetica', 'bold'); d.setFontSize(17);
  d.text('Sorteio Certo', M + 18, 23.8);
  d.setFont('helvetica', 'normal'); d.setFontSize(9.5); d.setTextColor(117, 100, 140);
  d.text('sorteiocerto.com', L - M, 23.4, { align: 'right' });
  d.setFontSize(10); d.text('CERTIFICADO DE SORTEIO', M, 38, { charSpace: 0.6 });

  let y = 62;
  d.setTextColor(...preto); d.setFont('helvetica', 'bold'); d.setFontSize(21);
  const titulo = d.splitTextToSize(limpo(reg.titulo) || rotuloTipo(reg.tipo), L - 2 * M).slice(0, 2);
  d.text(titulo, M, y); y += titulo.length * 9 + 2;
  d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(...cinza);
  const sub = d.splitTextToSize(`${rotuloTipo(reg.tipo)}, realizado em ${dataBR(reg.quando)} (horário do dispositivo do organizador).`, L - 2 * M);
  d.text(sub, M, y);
  y += 12 + (sub.length - 1) * 5;

  const linha = (rotulo, valor) => {
    d.setFont('helvetica', 'normal'); d.setFontSize(9); d.setTextColor(...cinza); d.text(rotulo.toUpperCase(), M, y, { charSpace: 0.3 });
    d.setFontSize(11.5); d.setTextColor(...preto);
    const t = d.splitTextToSize(limpo(valor), L - 2 * M - 52);
    d.text(t, M + 52, y); y += Math.max(1, t.length) * 5.4 + 3.2;
    d.setDrawColor(232, 226, 240); d.setLineWidth(0.2); d.line(M, y - 4, L - M, y - 4); y += 2.6;
  };
  if (reg.tipo === 'numeros') linha('Intervalo', `${reg.min.toLocaleString('pt-BR')} a ${reg.max.toLocaleString('pt-BR')}`);
  else linha('Participantes', `${reg.pessoas.toLocaleString('pt-BR')}${reg.total !== reg.pessoas ? ` (${reg.total.toLocaleString('pt-BR')} chances)` : ''}`);
  if (reg.regras?.lidos != null) linha('Comentários lidos', reg.regras.lidos.toLocaleString('pt-BR'));
  linha('Regras', regrasEmTexto(reg).join('; '));
  y += 4;

  // Lista todos os sorteados. Com muitos, usa duas colunas e abre páginas novas quando precisa.
  const FIM = 228;
  const bloco = (rotulo, itens, destaque) => {
    const grande = destaque && itens.length <= 12;
    const colunas = itens.length > 12 ? 2 : 1;
    const larg = (L - 2 * M) / colunas;
    const alt = grande ? 12 : 8.5;
    const titulo = (texto) => { d.setFont('helvetica', 'bold'); d.setFontSize(10); d.setTextColor(...cinza); d.text(texto.toUpperCase(), M, y, { charSpace: 0.4 }); y += grande ? 11 : 7; };
    if (y + alt > FIM) { d.addPage(); y = 24; }
    titulo(rotulo);
    for (let i = 0; i < itens.length; i += colunas) {
      if (y > FIM) { d.addPage(); y = 24; titulo(`${rotulo} (continuação)`); }
      for (let c = 0; c < colunas && i + c < itens.length; c++) {
        const x0 = M + c * larg;
        if (grande) { d.setFillColor(255, 244, 214); d.roundedRect(M, y - 7.6, L - 2 * M, alt, 2, 2, 'F'); }
        d.setFont('helvetica', 'bold'); d.setFontSize(grande ? 14 : 11.5); d.setTextColor(...preto);
        const texto = `${i + c + 1}.  ${limpo(mostrar(reg, itens[i + c]))}`;
        let cabe = texto;
        while (cabe.length > 6 && d.getTextWidth(cabe === texto ? cabe : `${cabe}...`) > larg - 8) cabe = cabe.slice(0, -1);
        d.text(cabe === texto ? texto : `${cabe}...`, x0 + 4, y);
      }
      y += alt + 1.6;
    }
    y += 5;
  };
  bloco(reg.tipo === 'numeros' ? 'Números sorteados' : (reg.ganhadores.length > 1 ? 'Ganhadores' : 'Ganhador(a)'), reg.ganhadores, true);
  if (reg.suplentes?.length) bloco('Suplentes, na ordem de chamada', reg.suplentes, false);
  if (y > 236) d.addPage();

  // conferência
  const yb = 240;
  d.setDrawColor(212, 202, 226); d.setLineWidth(0.3); d.roundedRect(M, yb, L - 2 * M, 38, 2.5, 2.5, 'S');
  d.setFont('helvetica', 'bold'); d.setFontSize(10.5); d.setTextColor(...preto); d.text('Como conferir este sorteio', M + 5, yb + 7.5);
  d.setFont('helvetica', 'normal'); d.setFontSize(8.6); d.setTextColor(...cinza);
  const temQr = link.length < 900;
  const larg = L - 2 * M - 10 - (temQr ? 34 : 0);
  d.text(d.splitTextToSize('O resultado foi calculado a partir da lista de participantes e da semente abaixo. Qualquer pessoa com esses dados refaz o sorteio e chega nos mesmos nomes. A página pública do resultado faz essa conferência automaticamente.', larg), M + 5, yb + 13);
  d.setFont('courier', 'normal'); d.setFontSize(7.4);
  if (reg.hash) d.text(`Lista (SHA-256): ${reg.hash}`, M + 5, yb + 28, { maxWidth: larg });
  d.text(`Semente: ${reg.semente}   Algoritmo v${reg.v}`, M + 5, yb + 33.5);
  if (temQr) {
    await carregar('/assets/vendor/qrcode.js');
    const q = window.qrcode(0, 'L'); q.addData(link); q.make();
    const n = q.getModuleCount(), lado = 30, px = lado / n;
    d.setFillColor(...preto);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d.rect(L - M - 4 - lado + c * px, yb + 4 + r * px, px + 0.02, px + 0.02, 'F');
  }
  d.setFont('helvetica', 'normal'); d.setFontSize(8.5); d.setTextColor(...cinza);
  d.text('Documento gerado em sorteiocerto.com. O Sorteio Certo não tem vínculo com o Instagram nem com a Meta.', M, 286.5);
  // assinatura de quem fez o sistema: discreta, aparece também no Pro
  const ass = 'Desenvolvido por My Dev Hub · ';
  const xLink = M + d.getTextWidth(ass);
  d.text(ass, M, 291.5);
  d.setFont('helvetica', 'bold'); d.setTextColor(214, 36, 122);
  d.textWithLink('mydevhub.club', xLink, 291.5, { url: 'https://mydevhub.club' });
  return d.output('blob');
}
