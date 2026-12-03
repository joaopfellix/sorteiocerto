# Sorteio Certo

Sorteador de comentários do Instagram, nomes e números, com resultado auditável. https://sorteiocerto.com

Site estático (HTML, CSS e JavaScript puros), sem etapa de build na hospedagem.

- `tools/gerar.mjs`: gera as páginas, o sitemap e o robots a partir de um molde. Rode `npm run build` depois de mexer nos textos.
- `assets/js/core.js`: motor do sorteio (leitura dos comentários, regras, sorteio reproduzível e conferência).
- `assets/js/app.js`, `palco.js`, `resultado-ui.js`, `saida.js`: tela do sorteador, animação, resultado, imagem para stories e certificado em PDF.
- `assets/js/config.js`: limite do plano grátis, preços e chave que liga o pagamento.
- `npm test`: testes do motor do sorteio.

Para ver no computador: `python3 -m http.server` na pasta e abrir http://localhost:8000.

## Pix dentro do site (Sync Pay)

- Tela: `assets/js/pix.js` abre a janela com QR Code e copia e cola, espera a confirmação e guarda o passe Pro (24 horas) no navegador.
- Servidor: `supabase/functions/sorteio-pix/` (criar, status, webhook) e a tabela em `supabase/migrations/`.
- Segredos ficam só no servidor: `SYNCPAY_CLIENT_SECRET` nos secrets da função e o resto na tabela fechada `sc_config`. Nunca neste repositório.
- Para ligar: publicar a função, conferir `apiPix` em `assets/js/config.js` e trocar `pagamentoAtivo` para `true`. Enquanto estiver `false`, o site segue todo liberado.
