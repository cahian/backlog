const test = require('node:test');
const assert = require('node:assert/strict');
const { preparar } = require('./rank.js');
const { indexar, selecionar, abrirEdicoes, sugestaoFisicaBR, plataformasPorTamanho } = require('./catalogo.js');

const fichas = [
  { titulo: 'Pétala', ano: '2000', nota: 4.8, votos: 100, pos: 1, grupo: 'petala', generos: ['Adventure'],
    empresas: ['Ateliê Azul'], plataformas: ['PC'], incluidas: [{ titulo: 'Pétala Deluxe' }],
    ptbr: 'legenda', fisica: ['Nintendo Switch', 'PlayStation 4'] },
  { titulo: 'Pétala HD', ano: '2015', nota: 4.4, votos: 50, pos: 2, grupo: 'petala', plataformas: ['Nintendo Switch'] },
  { titulo: 'Voo', ano: '2020', nota: 4.3, votos: 500, pos: 3, generos: ['RPG'], plataformas: ['Nintendo Switch'], remake: true,
    ptbr: 'dublagem', fisica: ['PlayStation 5'], fisicaDownload: ['Nintendo Switch 2'] },
  { titulo: 'Chave', ano: '2025', nota: 4.2, votos: 200, pos: 4, generos: ['Shooter'], plataformas: ['Nintendo Switch 2'],
    ptbr: 'legenda', fisicaDownload: ['Nintendo Switch 2'] },
  { titulo: 'Roda', ano: '', nota: 4.1, votos: 20, pos: 5, generos: ['Racing'] },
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
  const resultados = consultar({ genero: ['Racing', 'RPG'], plataforma: ['PC', 'Nintendo Switch'],
    de: '2020', ate: '2020', nota: '4.25', votos: '300', tipo: 'remake', top: '2' });
  assert.deepEqual(resultados.map(c => c.jogo.colocacao), [2]);
  assert.equal(consultar({ empresa: 'atelie', tipo: 'edicoes' })[0].numeroEdicoes, 3);
  assert.equal(consultar({ de: '2015', tipo: 'edicoes' }).length, 0);
  assert.equal(consultar({ q: '???' }).length, 0);
  assert.equal(consultar({ q: 'petala', confianca: '100' }).length, 0);
});

test('a ordenação usa o primeiro ano conhecido e mantém os índices e a classificação por nota', () => {
  const antes = JSON.stringify(catalogo);
  assert.deepEqual(consultar({ ordem: 'votos' }).map(c => c.jogo.colocacao), [2, 3, 1, 4]);
  assert.deepEqual(consultar({ ordem: 'recente' }).map(c => c.jogo.titulo), ['Chave', 'Voo', 'Pétala', 'Roda']);
  assert.deepEqual(consultar({ ordem: 'antigo' }).map(c => c.jogo.titulo), ['Pétala', 'Voo', 'Chave', 'Roda']);
  assert.deepEqual(consultar({ ordem: 'nome' }).map(c => c.jogo.titulo), ['Chave', 'Pétala', 'Roda', 'Voo']);
  assert.equal(JSON.stringify(catalogo), antes);
});

test('o limite de jogos se aplica depois da unificação e define a população da confiança', () => {
  const jogos = preparar(fichas, 2);
  assert.deepEqual(jogos.map(j => j.titulo), ['Pétala', 'Voo']);
  assert.deepEqual(jogos.map(j => j.mediana), [500, 150]);
  assert.equal(jogos[0].votos, 150);
});

test('a contagem de uma faceta respeita mídia completa vs Key Card/download', () => {
  const { contagens } = require('./catalogo.js');
  const f = { ...padrao, genero: ['Adventure'], plataforma: ['Nintendo Switch'] };
  assert.deepEqual([...contagens(catalogo, f, 'genero')], [['Adventure', 1], ['RPG', 1]]);
  const fCompleta = { ...padrao, fisica: 'completa' };
  assert.deepEqual([...contagens(catalogo, fCompleta, 'plataforma')], [
    ['Nintendo Switch', 1], ['PlayStation 4', 1], ['PlayStation 5', 1],
  ]);
  assert.equal(consultar({ fisica: 'completa', plataforma: ['Nintendo Switch 2'] }).length, 0);
  assert.deepEqual(consultar({ fisica: 'qualquer', plataforma: ['Nintendo Switch 2'] }).map(c => c.jogo.titulo), ['Voo', 'Chave']);
  assert.deepEqual(plataformasPorTamanho(catalogo), [
    'Nintendo Switch', 'Nintendo Switch 2', 'PC', 'PlayStation 4', 'PlayStation 5',
  ]);
});

test('prioriza Nintendo e seus consoles e separa jogo completo na mídia de Key Card/download', () => {
  assert.deepEqual(consultar({ fisica: 'completa' }).map(c => c.jogo.titulo), ['Pétala', 'Voo']);
  assert.deepEqual(consultar({ fisica: 'qualquer' }).map(c => c.jogo.titulo), ['Pétala', 'Voo', 'Chave']);
  assert.deepEqual(consultar({ fisica: 'download' }).map(c => c.jogo.titulo), ['Voo', 'Chave']);
  assert.deepEqual(consultar({ fisica: 'nao' }).map(c => c.jogo.titulo), ['Roda']);
  assert.deepEqual(consultar({ fisica: 'completa', acervo: 'meus' }).map(c => c.jogo.titulo), ['Pétala']);
  assert.deepEqual(consultar({ acervo: 'meus' }).map(c => c.jogo.titulo), ['Pétala', 'Voo', 'Chave']);

  // Nintendo Switch vem antes de PS4/PS5 quando ambos têm mídia completa
  assert.deepEqual(sugestaoFisicaBR(['PlayStation 5', 'PlayStation 4', 'Nintendo Switch']), {
    plataforma: 'Nintendo', console: 'Nintendo Switch', original: 'Nintendo Switch', tipoMidia: 'completa',
  });
  // PS3 vem antes de PS4/PS5 quando não há edição completa de Switch
  assert.deepEqual(sugestaoFisicaBR(['PlayStation 4', 'PlayStation 3']), {
    plataforma: 'PlayStation', console: 'PS3', original: 'PlayStation 3', tipoMidia: 'completa',
  });
  // Se Switch 2 é Key Card e PS5 tem disco completo, no modo completa recomenda PS5 (e ignora o Key Card)
  assert.deepEqual(sugestaoFisicaBR(['PlayStation 5'], [], ['Nintendo Switch 2'], 'completa'), {
    plataforma: 'PlayStation', console: 'PS5', original: 'PlayStation 5', tipoMidia: 'completa',
  });
  // Se só existe Key Card, retorna null em 'completa' e tipoMidia: 'download' em 'qualquer'
  assert.equal(sugestaoFisicaBR([], [], ['Nintendo Switch 2'], 'completa'), null);
  assert.deepEqual(sugestaoFisicaBR([], [], ['Nintendo Switch 2'], 'qualquer'), {
    plataforma: 'Nintendo', console: 'Nintendo Switch 2', original: 'Nintendo Switch 2', tipoMidia: 'download',
  });
  assert.deepEqual(sugestaoFisicaBR(['PlayStation 5'], ['Nintendo Switch 2'], ['Nintendo Switch 2'], 'qualquer'), {
    plataforma: 'Nintendo', console: 'Nintendo Switch 2', original: 'Nintendo Switch 2', tipoMidia: 'download',
  });
});

test('mantém edições físicas sem formato confirmado fora do padrão de jogo completo', () => {
  const incerteza = indexar(preparar([{
    titulo: 'Ritmo', ano: '2026', nota: 4, votos: 10, pos: 1,
    plataformas: ['Nintendo Switch 2'], fisicaIncerta: ['Nintendo Switch 2'],
  }], 1));
  const consultarIncerto = opcoes => selecionar(incerteza, { ...padrao, ...opcoes });
  assert.equal(consultarIncerto({ fisica: 'completa' }).length, 0);
  assert.equal(consultarIncerto({ fisica: 'download' }).length, 0);
  assert.equal(consultarIncerto({ fisica: 'incerta' }).length, 1);
  assert.equal(consultarIncerto({ fisica: 'qualquer' }).length, 1);
  assert.equal(consultarIncerto({ fisica: 'nao' }).length, 0);
  assert.equal(consultarIncerto({ fisica: 'incerta' })[0].sugestaoBR.tipoMidia, 'incerta');
  assert.equal(sugestaoFisicaBR([], [], [], 'qualquer', '', ['Nintendo Switch 2']).tipoMidia, 'incerta');
});
