import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../assets/js/core.js';

test('sorteio é reproduzível e não repete pessoa', async () => {
  const lista = ['ana', 'bia', 'ana', 'caio', 'duda', 'ana', 'edu'];
  const a = await c.sortear(lista, 4, 'abc');
  const b = await c.sortear(lista, 4, 'abc');
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, 4);
  assert.notDeepEqual(a, await c.sortear(lista, 4, 'abd'));
});

test('pedir mais ganhadores do que pessoas devolve todo mundo uma vez', async () => {
  const r = await c.sortear(['a', 'b', 'a'], 5, 's');
  assert.deepEqual(r.slice().sort(), ['a', 'b']);
});

test('distribuição é uniforme', async () => {
  const lista = ['a', 'b', 'c', 'd', 'e'];
  const cont = {};
  for (let i = 0; i < 4000; i++) {
    const [g] = await c.sortear(lista, 1, 'semente' + i);
    cont[g] = (cont[g] || 0) + 1;
  }
  for (const k of lista) assert.ok(cont[k] > 680 && cont[k] < 920, `${k}=${cont[k]}`);
});

test('números sem repetição ficam no intervalo e são distintos', async () => {
  const n = await c.sortearNumeros(1, 10, 10, 'x');
  assert.deepEqual(n.slice().sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const g = await c.sortearNumeros(1, 1e9, 3, 'x');
  assert.equal(new Set(g).size, 3);
  assert.ok(g.every((v) => v >= 1 && v <= 1e9));
  const cont = {};
  for (let i = 0; i < 3000; i++) {
    const [a, b] = await c.sortearNumeros(1, 3, 2, 'n' + i);
    cont[b] = (cont[b] || 0) + 1;
    assert.notEqual(a, b);
  }
  for (const k of [1, 2, 3]) assert.ok(cont[k] > 880 && cont[k] < 1120, `${k}=${cont[k]}`);
});

test('lê comentários copiados do Instagram', () => {
  const colado = `maria.silva
@ana_p @joao quero muito!
2 sem
3 curtidas
Responder
Ver tradução
lojadopedro
eu quero
1 d
Responder
maria.silva
de novo @bia
5 h
Responder`;
  const r = c.lerComentarios(colado);
  assert.equal(r.formato, 'instagram');
  assert.deepEqual(r.entradas.map((e) => e.usuario), ['maria.silva', 'lojadopedro', 'maria.silva']);
  assert.equal(r.entradas[0].texto, '@ana_p @joao quero muito!');
  assert.equal(r.entradas[1].texto, 'eu quero');
});

test('lê lista em linhas, com e sem comentário', () => {
  const r = c.lerComentarios(`usuario,comentario
@Maria quero @ana
pedro: eu @x @y
"carla","participando"
joao
isto não é um comentário válido`);
  assert.deepEqual(r.entradas.map((e) => e.usuario), ['maria', 'pedro', 'carla', 'joao']);
  assert.equal(r.entradas[2].texto, 'participando');
  assert.equal(r.ignoradas.length, 1);
});

test('regras: menções, exclusão, repetidos e palavra', () => {
  const e = [
    { usuario: 'ana', texto: '@bia @caio quero' },
    { usuario: 'ana', texto: '@duda @edu quero' },
    { usuario: 'loja', texto: '@a @b quero' },
    { usuario: 'bia', texto: '@ana quero' },
    { usuario: 'caio', texto: '@caio @caio @ana' },
    { usuario: 'edu', texto: '@x @y outro' },
  ];
  const r = c.aplicarRegras(e, { umaPorPessoa: true, minMencoes: 2, excluir: ['@Loja'], palavra: 'quero' });
  assert.deepEqual(r.validas.map((x) => x.usuario), ['ana']);
  assert.deepEqual(r.motivo, { excluidas: 1, semMencoes: 2, semPalavra: 1, repetidas: 1 });
  assert.equal(c.aplicarRegras(e, { umaPorPessoa: false }).validas.length, 6);
});

test('nomes: separa por linha e vírgula e remove repetidos', () => {
  assert.deepEqual(c.lerNomes('Ana Lima, Bia\nana lima\n Caio  Souza '), ['Ana Lima', 'Bia', 'Caio Souza']);
  assert.equal(c.lerNomes('a\na', false).length, 2);
});

test('conferência aceita registro verdadeiro e recusa adulterado', async () => {
  const lista = ['ana', 'bia', 'caio', 'duda', 'edu', 'fabi'];
  const semente = 'f00d';
  const r = await c.sortear(lista, 3, semente);
  const reg = { tipo: 'instagram', lista, hash: await c.hashLista(lista), semente, ganhadores: r.slice(0, 2), suplentes: r.slice(2) };
  assert.equal(await c.conferir(reg), true);
  const outro = lista.find((x) => !r.includes(x));
  assert.equal(await c.conferir({ ...reg, ganhadores: [outro, r[1]] }), false);
  assert.equal(await c.conferir({ ...reg, lista: [...lista, 'intruso'] }), false);
  const pacote = await c.desempacotar(await c.empacotar(reg));
  assert.deepEqual(pacote, reg);
  const num = { tipo: 'numeros', min: 1, max: 100, semente, ganhadores: await c.sortearNumeros(1, 100, 3, semente) };
  assert.equal(await c.conferir(num), true);
  assert.equal(await c.conferir({ ...num, ganhadores: [1, 2, 3] }), false);
});

test('revisão: casos de borda', async () => {
  // intervalo maior que o gerador cobre dá erro em vez de travar
  await assert.rejects(c.sortearNumeros(1, 9007199254740000, 2, 's'));
  // endereço de site colado não vira participante
  const l = c.lerComentarios('@ana quero\nhttps://instagram.com/p/xyz\nwww.site.com');
  assert.deepEqual(l.entradas.map((e) => e.usuario), ['ana']);
  assert.equal(l.ignoradas.length, 2);
  // palavra obrigatória não diferencia acento nem maiúscula
  const r = c.aplicarRegras([{ usuario: 'a', texto: 'EU QUÉRO' }, { usuario: 'b', texto: 'nada' }], { palavra: 'quero' });
  assert.deepEqual(r.validas.map((e) => e.usuario), ['a']);
  // marcadores de lista colada somem dos nomes
  assert.deepEqual(c.lerNomes('1. João\n- Maria\n• Pedro\n2) Ana\nJean-Luc\n3 Irmãos'), ['João', 'Maria', 'Pedro', 'Ana', 'Jean-Luc', '3 Irmãos']);
});
