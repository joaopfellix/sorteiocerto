// Gera assets/exemplo.json: um sorteio fictício, de verdade, para o botão "Ver um exemplo de resultado".
import { writeFile } from 'node:fs/promises';
import * as core from '../assets/js/core.js';

const comentarios = {
  'mari.confeitaria': 'Quero muito! @bia.lacos @duda.makes',
  'cafe.da.lu': 'Participando 😍 @rafa.estudio @nanda.doces',
  'pedro.barber': 'Bora! @leo.fit @gui.tattoo',
};
const lista = ['mari.confeitaria', 'bia.lacos', 'duda.makes', 'cafe.da.lu', 'rafa.estudio', 'nanda.doces', 'pedro.barber', 'leo.fit', 'gui.tattoo',
  'ana.flores', 'studio.bella', 'tati.papelaria', 'juh.nails', 'carol.croche', 'lari.bolos', 'vivi.semijoias', 'bruno.pets', 'lojinha.da.cris',
  'paula.fotografia', 'gabi.pilates', 'rei.do.acai', 'thais.brecho', 'nina.velas', 'dani.personalizados'];

for (let i = 0; ; i++) {
  const semente = (await core.sha256(`exemplo-sorteio-certo-${i}`)).slice(0, 32);
  const todos = await core.sortear(lista, 3, semente);
  if (todos.join() !== 'mari.confeitaria,cafe.da.lu,pedro.barber') continue;
  const reg = {
    v: core.VERSAO_ALGORITMO, tipo: 'instagram', titulo: 'Sorteio de Natal da Loja Bela (exemplo)', quando: '2026-12-01T22:30:00.000Z', semente, plano: 'gratis',
    lista, hash: await core.hashLista(lista), total: lista.length, pessoas: lista.length,
    ganhadores: todos.slice(0, 1), suplentes: todos.slice(1),
    regras: { umaPorPessoa: true, minMencoes: 2, excluir: ['lojabela'], palavra: '', lidos: 31 },
    comentarios,
  };
  if (!(await core.conferir(reg))) throw new Error('exemplo não confere');
  await writeFile(new URL('../assets/exemplo.json', import.meta.url), JSON.stringify(reg));
  console.log('exemplo pronto, tentativa', i);
  break;
}
