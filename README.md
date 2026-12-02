# Sorteio Certo

Sorteador de comentários do Instagram, nomes e números, com resultado auditável. https://sorteiocerto.com

Site estático (HTML, CSS e JavaScript puros), sem etapa de build na hospedagem.

- `tools/gerar.mjs`: gera as páginas, o sitemap e o robots a partir de um molde. Rode `npm run build` depois de mexer nos textos.
- `assets/js/core.js`: motor do sorteio (leitura dos comentários, regras, sorteio reproduzível e conferência).
- `assets/js/app.js`, `palco.js`, `resultado-ui.js`, `saida.js`: tela do sorteador, animação, resultado, imagem para stories e certificado em PDF.
- `assets/js/config.js`: limite do plano grátis, preços e chave que liga o pagamento.
- `npm test`: testes do motor do sorteio.

Para ver no computador: `python3 -m http.server` na pasta e abrir http://localhost:8000.
