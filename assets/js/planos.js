// Página de planos: o botão do Pro abre o Pix aqui mesmo.
import { passeAtivo, pedirPro } from './pix.js';

const botao = document.querySelector('#comprar-pro');
const pronto = (ate) => {
  botao.replaceWith(Object.assign(document.createElement('a'), { className: 'btn pri', href: '/', textContent: `Pro ativo até ${ate.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}. Fazer um sorteio` }));
};
const ativo = await passeAtivo();
if (ativo) pronto(ativo.ate);
else botao.addEventListener('click', async () => { if (await pedirPro('planos')) pronto((await passeAtivo()).ate); });
