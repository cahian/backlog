const test = require('node:test');
const assert = require('node:assert/strict');
const { preparar } = require('./rank.js');
const { indexar, selecionar, abrirEdicoes, sugestaoOndeJogar, sugestaoFisicaBR } = require('./catalogo.js');

const fichas = [
  { titulo: 'Pétala', ano: '2000', nota: 4.8, votos: 100, pos: 1, grupo: 'petala', generos: ['Adventure'],
    empresas: ['Ateliê Azul'], plataformas: ['Windows PC'], incluidas: [{ titulo: 'Pétala Deluxe' }],
    ptbr: 'legenda', fisica: ['Nintendo Switch', 'PlayStation 4'] },
  { titulo: 'Pétala HD', ano: '2015', nota: 4.4, votos: 50, pos: 2, grupo: 'petala', plataformas: ['Nintendo Switch'] },
  { titulo: 'Voo', ano: '2020', nota: 4.3, votos: 500, pos: 3, generos: ['RPG'], plataformas: ['Windows PC', 'PlayStation 5'], remake: true,
    ptbr: 'dublagem', fisica: ['PlayStation 5'] },
  { titulo: 'Chave', ano: '2025', nota: 4.2, votos: 200, pos: 4, generos: ['Shooter'], plataformas: ['Nintendo Switch 2', 'Windows PC'],
    ptbr: 'legenda', fisicaDownload: ['Nintendo Switch 2'] },
  { titulo: 'Dúvida', ano: '2025', nota: 4.15, votos: 120, pos: 5, generos: ['Indie'], plataformas: ['Nintendo Switch 2'],
    ptbr: 'legenda', fisicaIncerta: ['Nintendo Switch 2'] },
  { titulo: 'Roda', ano: '', nota: 4.1, votos: 20, pos: 6, generos: ['Racing'], plataformas: ['PlayStation 4'],
    fisica: ['PlayStation 4'] },
];
const padrao = { q: '', ordem: 'nota', genero: [], plataforma: [], empresa: '', de: '', ate: '',
  votos: '', nota: '', confianca: '', ptbr: '', fisica: '', acervo: '', tipo: '', top: '' };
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
  const resultados = consultar({ genero: ['Racing', 'RPG'], plataforma: ['Windows PC', 'Nintendo Switch'],
    de: '2020', ate: '2020', nota: '4.25', votos: '300', tipo: 'remake', top: '2' });
  assert.deepEqual(resultados.map(c => c.jogo.colocacao), [2]);
  assert.equal(consultar({ empresa: 'atelie', tipo: 'edicoes' })[0].numeroEdicoes, 3);
  assert.equal(consultar({ de: '2015', tipo: 'edicoes' }).length, 0);
  assert.equal(consultar({ q: '???' }).length, 0);
  assert.equal(consultar({ q: 'petala', confianca: '100' }).length, 0);
});

test('a ordenação usa o primeiro ano conhecido e mantém os índices e a classificação por nota', () => {
  const antes = JSON.stringify(catalogo);
  assert.deepEqual(consultar({ ordem: 'votos' }).map(c => c.jogo.colocacao), [2, 3, 1, 4, 5]);
  assert.deepEqual(consultar({ ordem: 'recente' }).map(c => c.jogo.titulo), ['Chave', 'Dúvida', 'Voo', 'Pétala', 'Roda']);
  assert.deepEqual(consultar({ ordem: 'antigo' }).map(c => c.jogo.titulo), ['Pétala', 'Voo', 'Chave', 'Dúvida', 'Roda']);
  assert.deepEqual(consultar({ ordem: 'nome' }).map(c => c.jogo.titulo), ['Chave', 'Dúvida', 'Pétala', 'Roda', 'Voo']);
  assert.equal(JSON.stringify(catalogo), antes);
});

test('o limite de jogos se aplica depois da unificação e define a população da confiança', () => {
  const jogos = preparar(fichas, 2);
  assert.deepEqual(jogos.map(j => j.titulo), ['Pétala', 'Voo']);
  assert.deepEqual(jogos.map(j => j.mediana), [500, 150]);
  assert.equal(jogos[0].votos, 150);
});

test('a contagem de plataformas respeita mídia física somente Nintendo', () => {
  const { contagens } = require('./catalogo.js');
  const f = { ...padrao, genero: ['Adventure'], plataforma: ['Nintendo Switch'] };
  assert.deepEqual([...contagens(catalogo, f, 'genero')], [['Adventure', 1]]);
  const fCompleta = { ...padrao, fisica: 'completa' };
  assert.deepEqual([...contagens(catalogo, fCompleta, 'plataforma')], [['Nintendo Switch', 1]]);
  assert.equal(consultar({ fisica: 'completa', plataforma: ['PlayStation 5'] }).length, 0);
  assert.deepEqual(consultar({ fisica: 'qualquer', plataforma: ['Nintendo Switch 2'] }).map(c => c.jogo.titulo), ['Chave', 'Dúvida']);
});

test('prioriza Nintendo (física só Nintendo) e cai para PC digital quando não há Nintendo', () => {
  assert.deepEqual(consultar({ acervo: 'nintendo_pc' }).map(c => c.jogo.titulo), ['Pétala', 'Voo', 'Chave', 'Dúvida']);
  assert.deepEqual(consultar({ acervo: 'nintendo' }).map(c => c.jogo.titulo), ['Pétala', 'Chave', 'Dúvida']);
  assert.deepEqual(consultar({ acervo: 'pc' }).map(c => c.jogo.titulo), ['Voo']);
  assert.deepEqual(consultar({ fisica: 'completa' }).map(c => c.jogo.titulo), ['Pétala']);
  assert.deepEqual(consultar({ fisica: 'download' }).map(c => c.jogo.titulo), ['Chave']);
  assert.deepEqual(consultar({ fisica: 'incerta' }).map(c => c.jogo.titulo), ['Dúvida']);

  // Pétala tem Nintendo Switch completo + PC -> sugere mídia física Nintendo Switch
  assert.deepEqual(sugestaoOndeJogar(catalogo[0]), {
    plataforma: 'Nintendo', console: 'Nintendo Switch', original: 'Nintendo Switch', formato: 'fisica', tipoMidia: 'completa',
  });
  // Voo tem PS5 físico + PC (sem Nintendo) -> sugere PC digital (nunca mídia física PlayStation)
  assert.deepEqual(sugestaoOndeJogar(catalogo[1]), {
    plataforma: 'PC', console: 'PC', original: 'Windows PC', formato: 'digital', tipoMidia: 'digital',
  });
  // Chave tem Switch 2 Key Card + PC -> prioriza Nintendo digital (com tipoMidia download para aviso)
  assert.deepEqual(sugestaoOndeJogar(catalogo[2]), {
    plataforma: 'Nintendo', console: 'Nintendo Switch 2', original: 'Nintendo Switch 2', formato: 'digital', tipoMidia: 'download',
  });
  // Roda é exclusivo PS4 -> null (não sugere mídia física PlayStation)
  assert.equal(sugestaoOndeJogar(catalogo[4]), null);
  // sugestaoFisicaBR nunca sugere PlayStation/Xbox
  assert.equal(sugestaoFisicaBR(['PlayStation 5', 'PlayStation 4']), null);
});
