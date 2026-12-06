const test = require('node:test');
const assert = require('node:assert/strict');
const { preparar, filtrar } = require('./rank.js');

const jogo = (pos, titulo, votos, grupo) => ({ pos, titulo, votos, grupo });

test('a mediana compara vizinhos antes de qualquer filtro', () => {
  const jogos = preparar([jogo(1, 'A', 1), jogo(2, 'B', 20), jogo(3, 'C', 2)]);
  assert.equal(jogos[0].mediana, 11);
  assert.equal(jogos[1].mediana, 1.5);
  assert.deepEqual(filtrar(jogos, { min: 0.25 }).map(j => j.pos), [2]);
});

test('jogos homônimos ficam separados e as edições explícitas ficam juntas', () => {
  const jogos = preparar([
    jogo(1, 'Resident Evil 4', 200, 're4-remake'),
    jogo(2, 'Resident Evil 4', 100, 're4-original'),
    jogo(3, 'Resident Evil 4: Ultimate HD Edition', 80, 're4-original'),
    jogo(4, 'Resident Evil 4: Separate Ways', 70),
  ]);
  const filtrados = filtrar(jogos);
  assert.deepEqual(filtrados.map(j => j.pos), [1, 2, 4]);
  assert.deepEqual(filtrados[1].versoes, ['Resident Evil 4: Ultimate HD Edition']);
});

test('entradas com o mesmo nome permanecem distintas sem um grupo revisado', () => {
  const jogos = preparar([jogo(1, 'Prey', 200), jogo(2, 'Prey', 100)]);
  assert.deepEqual(filtrar(jogos).map(j => j.pos), [1, 2]);
});

test('o grupo mantém a edição mais bem colocada que passa pelo corte', () => {
  const jogos = preparar([
    jogo(1, 'Outer Wilds: Archaeologist Edition', 10, 'outer-wilds'),
    jogo(2, 'Outer Wilds', 200, 'outer-wilds'),
    jogo(3, 'Outro jogo', 100),
  ]);
  assert.deepEqual(filtrar(jogos, { min: 0.25 }).map(j => j.pos), [2, 3]);
  assert.deepEqual(filtrar(jogos, { semDuplicados: false }).map(j => j.pos), [1, 2, 3]);
});
