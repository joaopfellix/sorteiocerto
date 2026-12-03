// Gera as páginas do site a partir de um molde só, para topo, rodapé e SEO ficarem iguais em todas.
// Uso: npm run build (os arquivos gerados ficam no repositório; a hospedagem só serve arquivos prontos).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://sorteiocerto.com';
const HOJE = new Date().toISOString().slice(0, 10);

const LOGO = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><defs><linearGradient id="sc-g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffb84d"/><stop offset=".45" stop-color="#ff3d8b"/><stop offset="1" stop-color="#9b4dff"/></linearGradient></defs><rect width="32" height="32" rx="9.5" fill="url(#sc-g)"/><path d="M9 16.5l5 5L23.5 11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

const NAV = [
  ['/', 'Instagram'],
  ['/sorteador-de-nomes/', 'Nomes'],
  ['/sorteador-de-numeros/', 'Números'],
  ['/planos/', 'Planos'],
];

function molde({ caminho, titulo, descricao, corpo, modo = '', scripts = '', jsonld = [], indexar = true }) {
  const url = SITE + caminho;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${titulo}</title>
<meta name="description" content="${descricao}">
<link rel="canonical" href="${url}">
${indexar ? '' : '<meta name="robots" content="noindex">\n'}<meta name="theme-color" content="#fdf7fb">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Sorteio Certo">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${descricao}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/img/og-2.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="alternate icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/assets/img/icone-180.png">
<link rel="preload" href="/assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/app.css">
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body${modo ? ` data-modo="${modo}"` : ''}>
<header class="topo"><div class="wrap">
<a class="marca" href="/" aria-label="Sorteio Certo, página inicial">${LOGO}<span>Sorteio Certo</span></a>
<nav class="nav" aria-label="Principal">${NAV.map(([h, t]) => `<a href="${h}"${h === caminho ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
</div></header>
<main>
${corpo}
</main>
<footer class="rodape"><div class="wrap">
<div><a class="marca" href="/">${LOGO}<span>Sorteio Certo</span></a></div>
<nav aria-label="Rodapé">
<a href="/">Sorteio de comentários</a><a href="/sorteador-de-nomes/">Sorteador de nomes</a><a href="/sorteador-de-numeros/">Sorteador de números</a><a href="/planos/">Planos</a><a href="/termos/">Termos de uso</a><a href="/privacidade/">Privacidade</a>
</nav>
<p class="nota">O Sorteio Certo é uma ferramenta independente, sem vínculo com o Instagram ou com a Meta. Use apenas em sorteios gratuitos para o participante. Feito por <a href="https://mydevhub.club" style="color:var(--text);text-decoration:underline">My Dev Hub</a>, criação de sites e sistemas.</p>
</div></footer>
${scripts}
</body>
</html>
`;
}

const faqHtml = (itens) => `<div class="faq">${itens.map(([p, r]) => `<details><summary>${p}</summary><p>${r}</p></details>`).join('')}</div>`;
const faqLd = (itens) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: itens.map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r.replace(/<[^>]+>/g, '') } })) });
const appLd = (nome, caminho, descricao) => ({ '@context': 'https://schema.org', '@type': 'WebApplication', name: nome, url: SITE + caminho, description: descricao, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Qualquer navegador', inLanguage: 'pt-BR', offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' } });

const outros = (atual) => `<section class="sec wrap"><h2>Outros sorteadores</h2><div class="outros">${[
  ['/', 'Comentários do Instagram', 'Sorteie entre quem comentou no post.'],
  ['/sorteador-de-nomes/', 'Sorteador de nomes', 'Cole uma lista e sorteie quantos quiser.'],
  ['/sorteador-de-numeros/', 'Sorteador de números', 'Números aleatórios em qualquer intervalo.'],
].filter(([h]) => h !== atual).map(([h, t, d]) => `<a href="${h}"><b>${t}</b><span>${d}</span></a>`).join('')}</div></section>`;

const auditavel = `<section class="sec wrap"><h2>Um sorteio que qualquer pessoa pode conferir</h2>
<div class="duas"><div class="prosa">
<p>Em todo sorteio alguém pergunta se foi combinado. No Sorteio Certo a resposta vem pronta: cada resultado ganha uma <strong>página pública</strong> com a lista de participantes, as regras e um código de conferência.</p>
<p>Quem abre essa página vê o sorteio ser <strong>refeito na hora</strong>, no próprio celular. Se alguém trocar um nome ou mexer na lista depois, a conferência falha e a página avisa.</p>
<p>O participante também pode digitar o próprio @ e ver se entrou no sorteio. Menos mensagem de “eu participei?” para você responder.</p>
<p class="ver-ex"><a class="btn" href="/resultado/?exemplo" target="_blank" rel="noopener">Ver um exemplo de resultado <span aria-hidden="true">→</span></a><small>O link da sua página aparece assim que o sorteio termina.</small></p>
</div>
<aside class="prova"><dl>
<div><dt>Lista travada</dt><dd>A lista de participantes recebe uma impressão digital (SHA-256). Mudou um nome, mudou a impressão.</dd></div>
<div><dt>Semente única</dt><dd>Cada sorteio usa uma semente gerada pelo gerador seguro do navegador, a mesma tecnologia usada em criptografia.</dd></div>
<div><dt>Resultado reproduzível</dt><dd>Lista e semente levam sempre aos mesmos ganhadores. Não existe “sortear de novo escondido”.</dd></div>
</dl></aside></div></section>`;

const luzes = Array.from({ length: 16 }, (_, i) => `<b class="luz" style="transform:rotate(${i * 22.5 + 11.25}deg) translateY(-2215%) translateZ(2px)"></b>`).join('');
const lados = Array.from({ length: 10 }, (_, i) => `<i class="lado" style="transform:translateZ(${-(i + 1) * 3}px)"></i>`).join('');
const cubo = `<div class="cubo">${[1, 2, 3, 4].map((i) => `<i style="transform:translateZ(${i * 3}px)"></i>`).join('')}<span class="tampa" style="transform:translateZ(15px)">${LOGO.replace(/sc-g/g, 'sc-h')}</span></div>`;
const pts = [['8%', '6%', '#f8408f', 12, 0], ['90%', '14%', '#8b5cf6', 10, 1.5], ['2%', '58%', '#fbbf24', 14, 3], ['96%', '52%', '#f9a8d4', 9, 2], ['20%', '92%', '#c4b5fd', 11, 4]]
  .map(([l, t, c, w, d]) => `<i class="pt" style="left:${l};top:${t};width:${w}px;height:${w}px;background:${c};animation-delay:-${d}s;transform:rotate(${d * 23}deg)"></i>`).join('');
const arte = (nome, rotulo) => `<div class="arte" aria-hidden="true">${pts}<div class="r3d"><span class="chao"></span><div class="mesa">${lados}<i class="aro"></i><div class="disco css"></div>${luzes}<span class="lustro"></span>${cubo}<span class="pino"></span></div></div><div class="ficha"><i>${CHECK}</i><span><b>${nome}</b><small>${rotulo}</small></span></div></div>`;
const cta = (texto) => `<div class="cta"><a class="btn pri gde" style="margin-left:0" href="#ferramenta">${texto}</a></div>`;

const paginas = [];

// ---------- início: comentários do Instagram ----------
{
  const faq = [
    ['O sorteio de comentários do Instagram é grátis?', 'Sim, para sorteios de até 50 participantes: você cola os comentários, define as regras e sorteia sem pagar e sem criar conta. Se o post tiver mais de 50 participantes, um Pix de R$ 14,90 libera participantes ilimitados por 24 horas. Não é assinatura.'],
    ['Preciso informar a senha do meu Instagram?', 'Não. O Sorteio Certo nunca pede a senha do Instagram. Você copia os comentários do seu post e cola aqui. A conexão oficial com o Instagram, pelo login da própria Meta, está a caminho para contas comerciais e de criador.'],
    ['Como copiar os comentários de um post?', 'Abra o post no instagram.com pelo computador, carregue todos os comentários, selecione do primeiro ao último, copie e cole na caixa. O sorteador reconhece o formato e mostra quantos comentários e pessoas encontrou para você conferir.'],
    ['Dá para exigir que a pessoa marque amigos?', 'Sim. Escolha o mínimo de amigos marcados e só entram no sorteio os comentários que tiverem essa quantidade de @ diferentes.'],
    ['Uma pessoa que comentou várias vezes tem mais chance?', 'Você decide. Por padrão cada pessoa participa uma vez. Se o seu regulamento diz que cada comentário é uma chance, basta desligar essa opção.'],
    ['O que são suplentes?', 'São os próximos sorteados, na ordem, para o caso de um ganhador não responder ou não cumprir as regras. Assim você não precisa fazer outro sorteio.'],
    ['Como provar que o sorteio não foi manipulado?', 'Compartilhe o link do resultado. A página refaz o sorteio na frente de quem abrir, usando a lista de participantes e a semente gravadas no resultado. Se algo for alterado, a conferência acusa.'],
    ['Posso gravar o sorteio para postar nos stories?', 'Pode. A animação abre em tela cheia no formato dos stories. Grave a tela do celular durante o sorteio ou baixe a imagem pronta do resultado.'],
    ['Posso usar para rifa ou sorteio pago?', 'Não. A ferramenta é para sorteios gratuitos para o participante. Rifas e sorteios com pagamento dependem de autorização do governo e não são permitidos aqui.'],
  ];
  const desc = 'Sorteie comentários do Instagram sem senha e sem cadastro. Grátis até 50 participantes. Defina ganhadores e suplentes e compartilhe um resultado que qualquer pessoa confere.';
  paginas.push({
    caminho: '/', modo: 'instagram',
    titulo: 'Sorteio Instagram grátis: sortear comentários online | Sorteio Certo',
    descricao: desc,
    jsonld: [appLd('Sorteio Certo', '/', desc), faqLd(faq)],
    scripts: '<script type="module" src="/assets/js/app.js"></script>',
    corpo: `<section class="abre wrap"><div>
<h1>Sorteio de Instagram que <em>ninguém contesta</em></h1>
<p class="sub">Cole os comentários do post, escolha as regras e sorteie. O resultado sai com link público e conferência automática, pronto para postar nos stories. Sem cadastro.</p>
<ul class="selos"><li>${CHECK}Grátis até 50 participantes</li><li>${CHECK}Sem pedir sua senha</li><li>${CHECK}Resultado auditável</li></ul>
${cta('Fazer sorteio grátis')}
</div>${arte('@mari.confeitaria', 'Ganhadora')}</section>
<div class="wrap" id="ferramenta"><noscript><p class="aviso alerta">Ative o JavaScript do navegador para usar o sorteador.</p></noscript></div>
<section class="sec wrap"><h2>Como fazer um sorteio no Instagram</h2>
<div class="tres">
<div><span class="n">01</span><h3>Cole os comentários</h3><p>Copie os comentários do post e cole na caixa. O sorteador separa quem comentou do que foi escrito e mostra a contagem para você conferir.</p></div>
<div><span class="n">02</span><h3>Defina as regras</h3><p>Quantos ganhadores e suplentes, quantos amigos marcados, se comentário repetido vale e quais contas ficam de fora, como a da própria loja.</p></div>
<div><span class="n">03</span><h3>Sorteie e compartilhe</h3><p>A animação roda em tela cheia para você gravar. Depois é só copiar o link do resultado, baixar a imagem para os stories e o certificado em PDF.</p></div>
</div></section>
${auditavel}
<section class="sec wrap"><h2>O que dá para configurar</h2>
<div class="duas"><div class="prosa">
<ul>
<li><strong>Ganhadores e suplentes:</strong> de 1 a 100, já na ordem de chamada.</li>
<li><strong>Amigos marcados:</strong> só vale o comentário com o mínimo de @ que você pedir.</li>
<li><strong>Comentários repetidos:</strong> uma chance por pessoa ou uma chance por comentário.</li>
<li><strong>Contas fora do sorteio:</strong> tire a sua conta, a de parceiros e a de funcionários.</li>
<li><strong>Palavra obrigatória:</strong> considere só quem escreveu a palavra ou hashtag do regulamento.</li>
</ul>
<p>Tudo roda no seu navegador. Os comentários que você cola não são enviados para lugar nenhum até você decidir compartilhar o resultado.</p>
</div>
<aside class="prova"><dl>
<div><dt>Regras do Instagram</dt><dd>Deixe claro no post que a promoção não é patrocinada nem administrada pelo Instagram, e escreva o regulamento na legenda.</dd></div>
<div><dt>Sorteio gratuito</dt><dd>Participar não pode custar nada. Sorteio com compra obrigatória ou pagamento precisa de autorização oficial.</dd></div>
</dl></aside></div></section>
<section class="sec wrap"><h2>Perguntas frequentes</h2>${faqHtml(faq)}</section>
${outros('/')}`,
  });
}

// ---------- sorteador de nomes ----------
{
  const faq = [
    ['Como funciona o sorteador de nomes?', 'Cole a lista com um nome por linha ou separados por vírgula, escolha quantos nomes sortear e clique em sortear. O resultado aparece com animação e pode ser compartilhado por link.'],
    ['Posso sortear mais de um nome de uma vez?', 'Sim, de 1 a 100 nomes por sorteio, além de suplentes na ordem de chamada.'],
    ['Nomes repetidos contam duas vezes?', 'Por padrão os repetidos são removidos. Se quiser que um nome repetido tenha mais chances, desligue a opção de remover repetidos.'],
    ['Serve para amigo secreto, sala de aula e equipe?', 'Serve para qualquer lista: alunos para apresentar trabalho, quem paga a conta, ordem de apresentação, brindes em evento ou ganhador de promoção.'],
    ['O sorteio é realmente aleatório?', 'Sim. A semente vem do gerador seguro do navegador e o resultado pode ser refeito e conferido por qualquer pessoa pela página pública.'],
  ];
  const desc = 'Sorteador de nomes online, grátis até 50 nomes. Cole a lista, escolha quantos nomes sortear, veja a animação e compartilhe um resultado que qualquer pessoa pode conferir.';
  paginas.push({
    caminho: '/sorteador-de-nomes/', modo: 'nomes',
    titulo: 'Sorteador de nomes online grátis | Sorteio Certo',
    descricao: desc,
    jsonld: [appLd('Sorteador de nomes', '/sorteador-de-nomes/', desc), faqLd(faq)],
    scripts: '<script type="module" src="/assets/js/app.js"></script>',
    corpo: `<section class="abre wrap"><div>
<h1>Sorteador de nomes <em>rápido e justo</em></h1>
<p class="sub">Cole a lista, escolha quantos nomes quer sortear e pronto. Sem cadastro, com resultado que dá para compartilhar e conferir.</p>
<ul class="selos"><li>${CHECK}Grátis até 50 nomes</li><li>${CHECK}Até 100 ganhadores</li><li>${CHECK}Com suplentes</li></ul>
${cta('Sortear nomes agora')}
</div>${arte('Camila Duarte', 'Nome sorteado')}</section>
<div class="wrap" id="ferramenta"><noscript><p class="aviso alerta">Ative o JavaScript do navegador para usar o sorteador.</p></noscript></div>
<section class="sec wrap"><h2>Como sortear nomes</h2>
<div class="tres">
<div><span class="n">01</span><h3>Cole a lista</h3><p>Um nome por linha ou separados por vírgula. Vale copiar direto de uma planilha ou de uma conversa.</p></div>
<div><span class="n">02</span><h3>Escolha a quantidade</h3><p>Defina quantos nomes serão sorteados e, se quiser, quantos suplentes ficam na reserva.</p></div>
<div><span class="n">03</span><h3>Sorteie</h3><p>O resultado aparece com animação em tela cheia, link público, imagem para compartilhar e certificado em PDF.</p></div>
</div></section>
${auditavel}
<section class="sec wrap"><h2>Perguntas frequentes</h2>${faqHtml(faq)}</section>
${outros('/sorteador-de-nomes/')}`,
  });
}

// ---------- sorteador de números ----------
{
  const faq = [
    ['Como sortear um número aleatório?', 'Informe o menor e o maior número, escolha quantos quer sortear e clique em sortear. Funciona com qualquer intervalo, de 1 a 10 ou de 1 a 1 milhão.'],
    ['Posso sortear vários números sem repetir?', 'Sim. Por padrão os números não se repetem. Para permitir repetição, como em um lançamento de dado, ligue a opção de número repetido.'],
    ['Posso usar em sorteio de cupons numerados?', 'Sim, desde que a participação seja gratuita. Distribua os números aos participantes, sorteie aqui e compartilhe o link do resultado.'],
    ['O número sorteado é mesmo aleatório?', 'Sim. O sorteio usa o gerador seguro do navegador e fica registrado com uma semente que permite refazer e conferir o resultado.'],
  ];
  const desc = 'Sorteador de números online e grátis. Escolha o intervalo e quantos números sortear, com ou sem repetição, e compartilhe um resultado que pode ser conferido.';
  paginas.push({
    caminho: '/sorteador-de-numeros/', modo: 'numeros',
    titulo: 'Sorteador de números online grátis | Sorteio Certo',
    descricao: desc,
    jsonld: [appLd('Sorteador de números', '/sorteador-de-numeros/', desc), faqLd(faq)],
    scripts: '<script type="module" src="/assets/js/app.js"></script>',
    corpo: `<section class="abre wrap"><div>
<h1>Sorteador de números <em>em um clique</em></h1>
<p class="sub">Escolha o intervalo, diga quantos números quer e sorteie. Com ou sem repetição, com resultado para compartilhar.</p>
<ul class="selos"><li>${CHECK}Grátis</li><li>${CHECK}Qualquer intervalo</li><li>${CHECK}Resultado conferível</li></ul>
${cta('Sortear números agora')}
</div>${arte('Número 27', 'Sorteado')}</section>
<div class="wrap" id="ferramenta"><noscript><p class="aviso alerta">Ative o JavaScript do navegador para usar o sorteador.</p></noscript></div>
<section class="sec wrap"><h2>Como sortear números</h2>
<div class="tres">
<div><span class="n">01</span><h3>Defina o intervalo</h3><p>Digite o menor e o maior número que podem sair.</p></div>
<div><span class="n">02</span><h3>Escolha a quantidade</h3><p>Um número só ou vários de uma vez, repetindo ou não.</p></div>
<div><span class="n">03</span><h3>Sorteie</h3><p>Veja a animação, copie o link do resultado e baixe o certificado.</p></div>
</div></section>
${auditavel}
<section class="sec wrap"><h2>Perguntas frequentes</h2>${faqHtml(faq)}</section>
${outros('/sorteador-de-numeros/')}`,
  });
}

// ---------- resultado ----------
paginas.push({
  caminho: '/resultado/', indexar: false,
  titulo: 'Resultado do sorteio | Sorteio Certo',
  descricao: 'Resultado oficial do sorteio, com conferência automática.',
  scripts: '<script type="module" src="/assets/js/resultado.js"></script>',
  corpo: `<div class="wrap" style="padding-top:32px"><div id="resultado"><div class="cartao"><p style="color:var(--muted)">Abrindo o resultado…</p></div></div>
<div id="chamada" hidden>
<div class="cartao" style="margin-top:14px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between">
<div><h2 style="font-size:20px">Faça o seu sorteio grátis</h2><p style="color:var(--muted);font-size:15px;margin-top:4px">Comentários do Instagram, nomes ou números, com resultado conferível como este.</p></div>
<a class="btn pri" href="/">Criar um sorteio</a></div>
</div></div>`,
});

// ---------- planos ----------
{
  const li = (t) => `<li>${CHECK}<span>${t}</span></li>`;
  paginas.push({
    caminho: '/planos/',
    titulo: 'Planos e preços | Sorteio Certo',
    scripts: '<script type="module" src="/assets/js/planos.js"></script>',
    descricao: 'Sorteio de Instagram grátis até 50 participantes. Plano Pro por sorteio, pago no Pix, e plano mensal para agências e social media.',
    corpo: `<section class="abre so wrap">
<h1 style="max-width:18ch">Grátis até 50 participantes. <em>Acima disso, R$ 14,90.</em></h1>
<p class="sub">Sorteio com até 50 participantes não custa nada, sempre. Tem mais de 50? Um Pix de R$ 14,90 libera participantes ilimitados por 24 horas, sem cadastro e sem assinatura.</p>
<div class="planos">
<div class="plano"><h2>Grátis</h2><p class="preco">R$ 0</p><p class="para">Para sorteios pequenos.</p>
<ul>${li('Até 50 participantes por sorteio')}${li('Sorteio de números sempre grátis')}${li('Todas as regras: amigos marcados, repetidos, suplentes')}${li('Animação em tela cheia para gravar')}${li('Link público com conferência')}${li('Imagem do resultado para stories')}${li('O resultado mostra um pequeno anúncio do My Dev Hub')}</ul>
<a class="btn" href="/">Fazer um sorteio</a></div>
<div class="plano dest"><h2>Pro</h2><p class="preco">R$ 14,90 <small>por 24 horas</small></p><p class="para">Para posts com mais de 50 participantes.</p>
<ul>${li('Participantes ilimitados')}${li('Certificado em PDF com QR Code de conferência')}${li('Resultado limpo, sem anúncio')}${li('Vale por 24 horas, para quantos sorteios quiser')}${li('Pix sem cadastro, liberado na hora')}</ul>
<button class="btn pri" type="button" id="comprar-pro">Liberar com Pix</button><p style="color:var(--muted);font-size:13px;text-align:center;margin-top:10px">Pagamento único. Não é assinatura.</p></div>
<div class="plano"><h2>Agência <small style="font:600 12px var(--body,inherit);letter-spacing:.04em;text-transform:uppercase;color:var(--acc);background:#ffe9f3;border-radius:99px;padding:4px 10px;vertical-align:middle;margin-left:6px">Em breve</small></h2><p class="preco">R$ 34,90 <small>por mês</small></p><p class="para">Para social media e agências. Ainda não está à venda.</p>
<ul>${li('Sorteios Pro ilimitados')}${li('Vários clientes na mesma conta')}${li('Certificados em todos os sorteios')}${li('Cancele quando quiser')}</ul>
<span class="btn" aria-disabled="true" style="opacity:.6;pointer-events:none">Em breve</span></div>
</div></section>
<section class="sec wrap"><h2>Dúvidas sobre os planos</h2>${faqHtml([
  ['Preciso de cartão de crédito?', 'Não. O pagamento é por Pix e a liberação acontece em segundos, sem assinatura escondida no plano Pro.'],
  ['Como funciona o Pro?', 'Você paga R$ 14,90 por Pix aqui mesmo na página, sem criar conta. Assim que o pagamento é aprovado, tudo fica liberado por 24 horas e você pode fazer quantos sorteios quiser nesse período.'],
  ['E se eu fechar a página depois de pagar?', 'O acesso fica guardado no navegador onde você pagou. É só voltar ao site no mesmo aparelho e navegador dentro das 24 horas.'],
  ['O que conta como participante?', 'Cada pessoa diferente que vale para o sorteio depois de aplicadas as regras. Quem comentou várias vezes conta como uma pessoa só.'],
  ['O plano grátis tem prazo?', 'Não. Sorteios de até 50 participantes continuam grátis.'],
  ['Posso pedir reembolso?', 'Sim. Compras online têm 7 dias de arrependimento. É só pedir pelo contato do site.'],
])}</section>`,
  });
}

// ---------- termos e privacidade ----------
paginas.push({
  caminho: '/termos/',
  titulo: 'Termos de uso | Sorteio Certo',
  descricao: 'Termos de uso do Sorteio Certo.',
  corpo: `<article class="wrap texto"><h1>Termos de uso</h1>
<p>Atualizado em ${HOJE.split('-').reverse().join('/')}.</p>
<h2>O que é o Sorteio Certo</h2>
<p>O Sorteio Certo é uma ferramenta online para sortear comentários, nomes e números. O serviço é oferecido por My Dev Hub, de João Pedro Félix, em Itumbiara, Goiás.</p>
<h2>Uso permitido</h2>
<ul><li>Use a ferramenta apenas em sorteios gratuitos para o participante.</li>
<li>Não use em rifas, bolões, jogos de azar ou qualquer sorteio que exija pagamento ou compra, salvo com a autorização oficial exigida por lei, que é responsabilidade exclusiva de quem organiza.</li>
<li>Quem organiza o sorteio responde pelo regulamento, pela entrega do prêmio e pelo cumprimento das regras da rede social onde a promoção acontece.</li></ul>
<h2>Sem vínculo com o Instagram</h2>
<p>O Sorteio Certo não é patrocinado, administrado nem associado ao Instagram ou à Meta. Instagram é marca da Meta Platforms, Inc.</p>
<h2>Como o resultado é calculado</h2>
<p>O sorteio é feito no navegador de quem organiza, com uma semente aleatória gerada no momento. O resultado depende da lista informada pelo organizador. Não verificamos se a lista colada corresponde aos comentários reais do post.</p>
<h2>Pagamentos</h2>
<p>Recursos pagos são cobrados por Pix. Você pode desistir da compra em até 7 dias, conforme o Código de Defesa do Consumidor.</p>
<h2>Limite de responsabilidade</h2>
<p>A ferramenta é fornecida como está. Não nos responsabilizamos por disputas entre organizadores e participantes nem por prêmios não entregues.</p>
<h2>Contato</h2>
<p>Dúvidas e pedidos: <a href="https://mydevhub.club/contato/">mydevhub.club/contato</a>.</p></article>`,
});
paginas.push({
  caminho: '/privacidade/',
  titulo: 'Política de privacidade | Sorteio Certo',
  descricao: 'Como o Sorteio Certo trata os dados dos sorteios.',
  corpo: `<article class="wrap texto"><h1>Política de privacidade</h1>
<p>Atualizado em ${HOJE.split('-').reverse().join('/')}.</p>
<h2>O que fica no seu aparelho</h2>
<p>Os comentários e nomes que você cola são processados no seu navegador. Nada é enviado para nossos servidores enquanto você monta e realiza o sorteio.</p>
<h2>O que vai no link do resultado</h2>
<p>Quando você copia o link do resultado ou gera o certificado, guardamos em nosso servidor os dados necessários para a conferência: nomes de usuário participantes, regras, data, ganhadores e o comentário dos sorteados. É isso que permite um link curto e um QR Code que funciona em qualquer sorteio. Quem recebe o link vê essas informações. Compartilhe apenas com quem deve ter acesso. Para pedir a exclusão de um resultado, fale com a gente.</p>
<h2>Dados de participantes</h2>
<p>Nomes de usuário e comentários são informações que os participantes publicaram de forma aberta no post. Usamos esses dados somente para realizar e comprovar o sorteio. Se você é participante e quer ser removido de um resultado, fale com quem organizou o sorteio ou com a gente.</p>
<h2>Senha do Instagram</h2>
<p>Nunca pedimos a senha do Instagram. Quando a conexão oficial estiver disponível, ela será feita pela tela de login da própria Meta, e você poderá revogar o acesso a qualquer momento nas configurações do Instagram.</p>
<h2>Pagamentos</h2>
<p>Pagamentos por Pix são processados por um provedor de pagamentos. Não armazenamos dados bancários.</p>
<h2>Contagem de uso</h2>
<p>Para melhorar o serviço, contamos quantos sorteios são feitos, de que tipo e em que faixa de tamanho, e quantas vezes a oferta do plano Pro é aberta. Essa contagem é anônima: não registra nomes, lista de participantes, endereço IP nem usa cookies.</p>
<h2>Seus direitos</h2>
<p>Você pode pedir acesso, correção ou exclusão de dados conforme a LGPD pelo contato em <a href="https://mydevhub.club/contato/">mydevhub.club/contato</a>.</p></article>`,
});

paginas.push({
  caminho: '/404.html', indexar: false,
  titulo: 'Página não encontrada | Sorteio Certo',
  descricao: 'Página não encontrada.',
  corpo: `<article class="wrap texto"><h1>Página não encontrada</h1><p>O endereço não existe ou mudou.</p><p><a class="btn pri" href="/">Ir para o sorteador</a></p></article>`,
});

for (const p of paginas) {
  const arq = p.caminho.endsWith('.html') ? join(RAIZ, p.caminho) : join(RAIZ, p.caminho, 'index.html');
  mkdirSync(dirname(arq), { recursive: true });
  writeFileSync(arq, molde(p));
}

const noMapa = paginas.filter((p) => p.indexar !== false);
writeFileSync(join(RAIZ, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${noMapa.map((p) => `<url><loc>${SITE}${p.caminho}</loc><lastmod>${HOJE}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(RAIZ, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(join(RAIZ, 'assets/img/favicon.svg'), LOGO.replace(' width="28" height="28" aria-hidden="true"', ' xmlns="http://www.w3.org/2000/svg"'));
console.log(`${paginas.length} páginas geradas`);
