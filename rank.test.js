const test = require('node:test');
const assert = require('node:assert/strict');
const { preparar } = require('./rank.js');

const jogo = (pos, titulo, votos, grupo, nota = 4.5) => ({ pos, titulo, votos, grupo, nota, ano: "2004", url: `/games/${pos}/` });

test('a confiança varia com a mediana e preserva a nota e a ordem', () => {
  const jogos = preparar([jogo(1, 'A', 1, null, 4.6), jogo(2, 'B', 20), jogo(3, 'C', 2)]);
  assert.equal(jogos[0].mediana, 11);
  assert.equal(jogos[1].mediana, 1.5);
  assert.equal(jogos[0].conf, 1 / 12);
  assert.equal(jogos[1].conf, 20 / 21.5);
  assert.deepEqual(jogos.map(j => [j.pos, j.nota]), [[1, 4.6], [2, 4.5], [3, 4.5]]);
});

test('igualar a mediana rende 50% e dobrar os votos rende dois terços', () => {
  const iguais = preparar([jogo(1, 'A', 100), jogo(2, 'B', 100)]);
  assert.deepEqual(iguais.map(j => j.conf), [0.5, 0.5]);

  const diferentes = preparar([jogo(1, 'A', 50), jogo(2, 'B', 100)]);
  assert.deepEqual(diferentes.map(j => j.conf), [1 / 3, 2 / 3]);
});

test('jogos homônimos ficam separados e as edições explícitas ficam juntas', () => {
  const jogos = preparar([
    jogo(1, 'Resident Evil 4', 200, 're4-remake'),
    jogo(2, 'Resident Evil 4', 100, 're4-original'),
    jogo(3, 'Resident Evil 4: Ultimate HD Edition', 80, 're4-original'),
    jogo(4, 'Resident Evil 4: Separate Ways', 70),
  ]);
  assert.deepEqual(jogos.map(j => j.pos), [1, 2, 4]);
  assert.deepEqual(jogos[1].versoes, [{ titulo: 'Resident Evil 4: Ultimate HD Edition', ano: '2004', url: '/games/3/' }]);
});

test('entradas com o mesmo nome permanecem distintas sem um grupo revisado', () => {
  const jogos = preparar([jogo(1, 'Prey', 200), jogo(2, 'Prey', 100)]);
  assert.deepEqual(jogos.map(j => j.pos), [1, 2]);
});

test('o grupo mantém a edição mais bem colocada e a mediana exclui a edição repetida', () => {
  const jogos = preparar([
    jogo(1, 'Outer Wilds: Archaeologist Edition', 10, 'outer-wilds'),
    jogo(2, 'Outer Wilds', 200, 'outer-wilds'),
    jogo(3, 'Outro jogo', 100),
  ]);
  assert.deepEqual(jogos.map(j => j.pos), [1, 3]);
  assert.equal(jogos[0].votos, 10);
  assert.equal(jogos[0].mediana, 100);
  assert.equal(jogos[0].conf, 10 / 110);
  assert.deepEqual(jogos[0].versoes, [{ titulo: 'Outer Wilds', ano: '2004', url: '/games/2/' }]);
});
