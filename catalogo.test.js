const test = require('node:test');
const assert = require('node:assert/strict');
const { preparar } = require('./rank.js');
const { indexar, selecionar, abrirEdicoes, sugestaoFisicaBR } = require('./catalogo.js');

const fichas = [
  { titulo: 'Pétala', ano: '2000', nota: 4.8, votos: 100, pos: 1, grupo: 'petala', generos: ['Adventure'],
    empresas: ['Ateliê Azul'], plataformas: ['PC'], incluidas: [{ titulo: 'Pétala Deluxe' }],
    ptbr: 'legenda', fisica: ['Switch'] },
  { titulo: 'Pétala HD', ano: '2015', nota: 4.4, votos: 50, pos: 2, grupo: 'petala', plataformas: ['Switch'] },
  { titulo: 'Voo', ano: '2020', nota: 4.3, votos: 500, pos: 3, generos: ['RPG'], plataformas: ['Switch'], remake: true,
    ptbr: 'dublagem', fisica: ['PlayStation 5', 'Switch'] },
  { titulo: 'Roda', ano: '', nota: 4.1, votos: 20, pos: 4, generos: ['Racing'] },
];
const padrao = { q: '', ordem: 'nota', genero: [], plataforma: [], empresa: '', de: '', ate: '',
  votos: '', nota: '', confianca: '', ptbr: '', fisica: '', tipo: '', top: '' };
const catalogo = indexar(preparar(fichas));
const consultar = opcoes => selecionar(catalogo, { ...padrao, ...opcoes });

test('a busca combina palavras do título, edições e metadados em português e na língua da fonte', () => {
  for (const q of ['petala switch', 'aventura atelie', 'Adventure', 'Pétala Deluxe', 'petala HD']) {
    assert.deepEqual(consultar({ q }).map(c => c.jogo.titulo), ['Pétala']);
  }
  assert.ok(abrirEdicoes(catalogo[0], 'petala hd switch'));
  assert.ok(!abrirEdicoes(catalogo[0], 'aventura atelie'));
});

test('as facetas aceitam múltiplas opções e se combinam com ano, nota, votos e posição', () => {
  const resultados = consultar({ genero: ['Racing', 'RPG'], plataforma: ['PC', 'Switch'],
    de: '2020', ate: '2020', nota: '4.25', votos: '300', tipo: 'remake', top: '2' });
  assert.deepEqual(resultados.map(c => c.jogo.colocacao), [2]);
  assert.equal(consultar({ empresa: 'atelie', tipo: 'edicoes' })[0].numeroEdicoes, 3);
  assert.equal(consultar({ de: '2015', tipo: 'edicoes' }).length, 0);
  assert.equal(consultar({ q: '???' }).length, 0);
  assert.equal(consultar({ q: 'petala', confianca: '100' }).length, 0);
});

test('a ordenação usa o primeiro ano conhecido e mantém os índices e a classificação por nota', () => {
  const antes = JSON.stringify(catalogo);
  assert.deepEqual(consultar({ ordem: 'votos' }).map(c => c.jogo.colocacao), [2, 1, 3]);
  assert.deepEqual(consultar({ ordem: 'recente' }).map(c => c.jogo.titulo), ['Voo', 'Pétala', 'Roda']);
  assert.deepEqual(consultar({ ordem: 'antigo' }).map(c => c.jogo.titulo), ['Pétala', 'Voo', 'Roda']);
  assert.deepEqual(consultar({ ordem: 'nome' }).map(c => c.jogo.titulo), ['Pétala', 'Roda', 'Voo']);
  assert.equal(JSON.stringify(catalogo), antes);
});

test('o limite de jogos se aplica depois da unificação e define a população da confiança', () => {
  const jogos = preparar(fichas, 2);
  assert.deepEqual(jogos.map(j => j.titulo), ['Pétala', 'Voo']);
  assert.deepEqual(jogos.map(j => j.mediana), [500, 150]);
  assert.equal(jogos[0].votos, 150);
});

test('a contagem de uma faceta respeita os outros filtros e permite somar alternativas', () => {
  const { contagens } = require('./catalogo.js');
  const f = { ...padrao, genero: ['Adventure'], plataforma: ['Switch'] };
  assert.deepEqual([...contagens(catalogo, f, 'genero')], [['Adventure', 1], ['RPG', 1]]);
  assert.deepEqual([...contagens(catalogo, f, 'plataforma')], [['PC', 1], ['Switch', 1]]);
  const fFisica = { ...padrao, fisica: 'sim' };
  assert.deepEqual([...contagens(catalogo, fFisica, 'plataforma')], [['Switch', 2], ['PlayStation 5', 1]]);
  assert.equal(consultar({ fisica: 'sim', plataforma: ['PC'] }).length, 0);
  assert.deepEqual(consultar({ fisica: 'sim', plataforma: ['PlayStation 5'] }).map(c => c.jogo.titulo), ['Voo']);
});

test('filtra por PT-BR, mídia física e sugere plataforma e console no Brasil', () => {
  assert.deepEqual(consultar({ ptbr: 'legenda' }).map(c => c.jogo.titulo), ['Pétala', 'Voo']);
  assert.deepEqual(consultar({ ptbr: 'dublagem' }).map(c => c.jogo.titulo), ['Voo']);
  assert.deepEqual(consultar({ fisica: 'sim' }).map(c => c.jogo.titulo), ['Pétala', 'Voo']);
  assert.deepEqual(consultar({ fisica: 'nao' }).map(c => c.jogo.titulo), ['Roda']);
  assert.deepEqual(sugestaoFisicaBR(['Nintendo Switch', 'PlayStation 5']), {
    plataforma: 'PlayStation', console: 'PS5', original: 'PlayStation 5',
  });
  assert.deepEqual(sugestaoFisicaBR(['Nintendo Switch', 'PlayStation 5'], ['Nintendo Switch']), {
    plataforma: 'Nintendo', console: 'Nintendo Switch', original: 'Nintendo Switch',
  });
  assert.equal(sugestaoFisicaBR([]), null);
});
