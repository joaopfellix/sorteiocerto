// Ajustes do produto. Mudar aqui muda no site inteiro.
export const CONFIG = {
  site: 'https://sorteiocerto.com',
  // Endereço das funções do servidor (Supabase). Vazio = o link do resultado carrega os dados nele mesmo.
  api: '',
  // Enquanto o Pix não estiver ligado, tudo fica liberado como oferta de lançamento.
  // Endereço do servidor do Pix (função sorteio-pix). Para ligar a cobrança, troque pagamentoAtivo para true.
  apiPix: 'https://rfmksbtnzhrekngezpjj.supabase.co/functions/v1/sorteio-pix',
  pagamentoAtivo: false,
  // Chave pública que confere o passe Pro assinado pelo servidor (a chave privada fica só no servidor).
  chavePasse: { kty: 'EC', crv: 'P-256', x: 'eIkP_nmBQpxai3aK6gsa7YeqgYIZnQnIYXeK0pf0928', y: 'NhHKm-kijC9cmbZq2sXHcfYTZe-skhr8FBsV0G3TRtQ' },
  limiteGratis: 50,
  precoPro: '14,90',
  precoAgencia: '34,90',
};
