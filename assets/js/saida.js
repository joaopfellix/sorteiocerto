// Arquivos que o organizador baixa: imagem 1080x1920 para stories e certificado em PDF.
// Só é carregado quando alguém clica em baixar.
import { dataBR, rotuloTipo, mostrar, plural } from './dom.js';
import { regrasEmTexto } from './resultado-ui.js';

const VERDE = '#35e088', OURO = '#ffcf4d', FUNDO = '#0a0d0b', TEXTO = '#eef2ee', CINZA = '#95a39a';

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

function arredondado(ctx, x, y, w, a, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, a, r);
}

export async function imagemStories(reg) {
  await document.fonts.load('800 80px Bricolage');
  await document.fonts.load('500 30px Inter');
  const L = 1080, A = 1920, M = 90;
  const c = document.createElement('canvas');
  c.width = L; c.height = A;
  const x = c.getContext('2d');
  x.fillStyle = FUNDO; x.fillRect(0, 0, L, A);
  const g = x.createRadialGradient(L / 2, 0, 0, L / 2, 0, 1100);
  g.addColorStop(0, '#14271d'); g.addColorStop(1, 'rgba(10,13,11,0)');
  x.fillStyle = g; x.fillRect(0, 0, L, A);

  // marca
  x.fillStyle = VERDE; arredondado(x, M, 250, 64, 64, 18); x.fill();
  x.strokeStyle = '#04140b'; x.lineWidth = 7.5; x.lineCap = 'round'; x.lineJoin = 'round';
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
  x.fillStyle = '#221a00'; x.textBaseline = 'middle'; x.fillText(rot, M + 28, y + 31);
  x.textBaseline = 'alphabetic';
  y += 110;

  // nomes
  const nomes = reg.ganhadores.slice(0, 8).map((n) => mostrar(reg, n));
  if (nomes.length === 1) {
    const t = caber(x, nomes[0], L - 2 * M, 124, 54, '800 %px Bricolage');
    x.fillStyle = TEXTO; x.fillText(nomes[0], M, y + t * 0.8);
    y += t + 50;
    const com = reg.comentarios?.[reg.ganhadores[0]];
    if (com) {
      x.fillStyle = CINZA; x.font = '500 38px Inter';
      for (const l of quebrar(x, `“${com}”`, L - 2 * M).slice(0, 3)) { x.fillText(l, M, y + 30); y += 54; }
    }
  } else {
    const alt = nomes.length > 5 ? 96 : 122;
    nomes.forEach((n, i) => {
      x.fillStyle = 'rgba(255,255,255,.055)'; arredondado(x, M, y, L - 2 * M, alt - 18, 24); x.fill();
      x.fillStyle = OURO; x.beginPath(); x.arc(M + 56, y + (alt - 18) / 2, 28, 0, 7); x.fill();
      x.fillStyle = '#221a00'; x.font = '800 30px Bricolage'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(i + 1, M + 56, y + (alt - 18) / 2 + 2);
      x.textAlign = 'left'; x.fillStyle = TEXTO;
      caber(x, n, L - 2 * M - 140, nomes.length > 5 ? 44 : 54, 26, '700 %px Bricolage');
      x.fillText(n, M + 108, y + (alt - 18) / 2 + 2);
      x.textBaseline = 'alphabetic';
      y += alt;
    });
    if (reg.ganhadores.length > 8) { x.fillStyle = CINZA; x.font = '500 30px Inter'; x.fillText(`e mais ${reg.ganhadores.length - 8} no resultado completo`, M, y + 30); }
  }

  // rodapé
  x.fillStyle = 'rgba(53,224,136,.12)'; arredondado(x, M, A - 420, 418, 62, 31); x.fill();
  x.strokeStyle = VERDE; x.lineWidth = 6; x.beginPath(); x.moveTo(M + 26, A - 388); x.lineTo(M + 36, A - 378); x.lineTo(M + 54, A - 399); x.stroke();
  x.fillStyle = VERDE; x.font = '600 30px Inter'; x.textBaseline = 'middle'; x.fillText('Sorteio auditável', M + 74, A - 388);
  x.textBaseline = 'alphabetic';
  x.fillStyle = CINZA; x.font = '500 26px Inter';
  x.fillText(`Código de conferência: ${(reg.hash || reg.semente).slice(0, 16)}`, M, A - 310);
  x.fillStyle = TEXTO; x.font = '700 40px Bricolage'; x.fillText('sorteiocerto.com', M, A - 250);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

// jsPDF usa fontes padrão (Latin-1): tira emoji e afins para não virar símbolo estranho.
const limpo = (t) => String(t).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x20-\x7e\xa0-\xff]/g, '').replace(/\s+/g, ' ').trim();

export async function certificadoPDF(reg, link) {
  await carregar('/assets/vendor/jspdf.umd.min.js');
  const { jsPDF } = window.jspdf;
  const d = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = 210, M = 20;
  const cinza = [105, 115, 109], preto = [16, 22, 18];

  d.setFillColor(10, 13, 11); d.rect(0, 0, L, 46, 'F');
  d.setFillColor(53, 224, 136); d.roundedRect(M, 15, 13, 13, 3.4, 3.4, 'F');
  d.setDrawColor(4, 20, 11); d.setLineWidth(1.5); d.setLineCap('round'); d.setLineJoin('round');
  d.lines([[2.1, 2.2], [3.9, -4.4]], M + 3.6, 21.8, [1, 1], 'S', false);
  d.setTextColor(238, 242, 238); d.setFont('helvetica', 'bold'); d.setFontSize(17);
  d.text('Sorteio Certo', M + 18, 23.8);
  d.setFont('helvetica', 'normal'); d.setFontSize(9.5); d.setTextColor(149, 163, 154);
  d.text('sorteiocerto.com', L - M, 23.4, { align: 'right' });
  d.setFontSize(10); d.text('CERTIFICADO DE SORTEIO', M, 38, { charSpace: 0.6 });

  let y = 62;
  d.setTextColor(...preto); d.setFont('helvetica', 'bold'); d.setFontSize(21);
  const titulo = d.splitTextToSize(limpo(reg.titulo) || rotuloTipo(reg.tipo), L - 2 * M).slice(0, 2);
  d.text(titulo, M, y); y += titulo.length * 9 + 2;
  d.setFont('helvetica', 'normal'); d.setFontSize(11); d.setTextColor(...cinza);
  d.text(`${rotuloTipo(reg.tipo)}, realizado em ${dataBR(reg.quando)} (horário do dispositivo do organizador).`, M, y);
  y += 12;

  const linha = (rotulo, valor) => {
    d.setFont('helvetica', 'normal'); d.setFontSize(9); d.setTextColor(...cinza); d.text(rotulo.toUpperCase(), M, y, { charSpace: 0.3 });
    d.setFontSize(11.5); d.setTextColor(...preto);
    const t = d.splitTextToSize(limpo(valor), L - 2 * M - 52);
    d.text(t, M + 52, y); y += Math.max(1, t.length) * 5.4 + 3.2;
    d.setDrawColor(226, 231, 227); d.setLineWidth(0.2); d.line(M, y - 4, L - M, y - 4); y += 2.6;
  };
  if (reg.tipo === 'numeros') linha('Intervalo', `${reg.min.toLocaleString('pt-BR')} a ${reg.max.toLocaleString('pt-BR')}`);
  else linha('Participantes', `${reg.pessoas.toLocaleString('pt-BR')}${reg.total !== reg.pessoas ? ` (${reg.total.toLocaleString('pt-BR')} chances)` : ''}`);
  if (reg.regras?.lidos != null) linha('Comentários lidos', reg.regras.lidos.toLocaleString('pt-BR'));
  linha('Regras', regrasEmTexto(reg).join('; '));
  y += 4;

  const bloco = (rotulo, itens, destaque) => {
    d.setFont('helvetica', 'bold'); d.setFontSize(10); d.setTextColor(...cinza); d.text(rotulo.toUpperCase(), M, y, { charSpace: 0.4 }); y += destaque ? 11 : 7;
    itens.forEach((g, i) => {
      if (y > 232) return;
      const alt = destaque ? 12 : 8.5;
      if (destaque) { d.setFillColor(238, 250, 243); d.roundedRect(M, y - 7.6, L - 2 * M, alt, 2, 2, 'F'); }
      d.setFont('helvetica', 'bold'); d.setFontSize(destaque ? 14 : 11.5); d.setTextColor(...preto);
      d.text(`${i + 1}.  ${limpo(mostrar(reg, g))}`, M + 4, y);
      y += alt + 1.6;
    });
    y += 5;
  };
  bloco(reg.tipo === 'numeros' ? 'Números sorteados' : (reg.ganhadores.length > 1 ? 'Ganhadores' : 'Ganhador(a)'), reg.ganhadores.slice(0, 12), true);
  if (reg.suplentes?.length) bloco('Suplentes, na ordem de chamada', reg.suplentes.slice(0, 8), false);

  // conferência
  const yb = 240;
  d.setDrawColor(200, 208, 203); d.setLineWidth(0.3); d.roundedRect(M, yb, L - 2 * M, 38, 2.5, 2.5, 'S');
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
  d.text('Documento gerado em sorteiocerto.com. O Sorteio Certo não tem vínculo com o Instagram nem com a Meta.', M, 288);
  return d.output('blob');
}
