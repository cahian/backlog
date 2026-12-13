(function (root) {
  const alfabeto = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });
  const traducoes = {
    Adventure: 'Aventura', Arcade: 'Arcade', Card: 'Cartas', 'Card & Board Game': 'Cartas e tabuleiro',
    Fighting: 'Luta', Indie: 'Indie', MOBA: 'MOBA', Music: 'Música', Pinball: 'Pinball',
    Platform: 'Plataforma', 'Point-and-click': 'Aponte e clique', Puzzle: 'Quebra-cabeça',
    Quiz: 'Quiz', 'Quiz/Trivia': 'Quiz', Racing: 'Corrida', 'Real Time Strategy (RTS)': 'Estratégia em tempo real',
    'Role-playing (RPG)': 'RPG', RPG: 'RPG', Shooter: 'Tiro', Simulator: 'Simulação', Sport: 'Esporte',
    Strategy: 'Estratégia', Tactical: 'Tática', 'Turn-based strategy (TBS)': 'Estratégia por turnos',
    'Hack and slash/Beat ’em up': 'Hack and slash', Brawler: 'Briga de rua',
    'Visual Novel': 'Visual novel', 'Real Time Strategy': 'Estratégia em tempo real',
    'Turn Based Strategy': 'Estratégia por turnos', 'Point-and-Click': 'Aponte e clique',
  };
  const generoPt = nome => traducoes[nome] || nome;
  const siglas = {
    PlayStation: 'PS1 PSX', 'PlayStation 2': 'PS2', 'PlayStation 3': 'PS3', 'PlayStation 4': 'PS4',
    'PlayStation 5': 'PS5', 'PlayStation Portable': 'PSP', 'PlayStation Vita': 'PS Vita PSVita',
    'Nintendo 64': 'N64', 'Nintendo GameCube': 'GCN Game Cube', 'Game Boy Advance': 'GBA',
    'Game Boy Color': 'GBC', 'Nintendo DS': 'NDS', 'Nintendo 3DS': '3DS', 'New Nintendo 3DS': '3DS N3DS',
    'Nintendo Switch': 'Switch NSW', 'Nintendo Switch 2': 'Switch 2 NSW2',
    'Nintendo Entertainment System': 'NES',
    'Super Nintendo Entertainment System': 'SNES Super Nintendo', 'Super Famicom': 'SFC SNES',
    'Sega Mega Drive/Genesis': 'Mega Drive Genesis', 'Xbox Series X|S': 'Xbox Series X Xbox Series S XSX XSS',
  };
  const normalizar = texto => texto.normalize('NFD').replace(/\p{M}/gu, '').replace(/['’]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const termos = texto => normalizar(texto).split(' ').filter(Boolean);
  const contem = (texto, palavras) => palavras.every(palavra => texto.includes(palavra));

  const CONSOLES_BR = [
    ['PlayStation 5', 'PlayStation', 'PS5'],
    ['PlayStation 4', 'PlayStation', 'PS4'],
    ['Nintendo Switch', 'Nintendo', 'Nintendo Switch'],
    ['Nintendo Switch 2', 'Nintendo', 'Nintendo Switch 2'],
    ['Xbox Series X|S', 'Xbox', 'Xbox Series X'],
    ['Xbox One', 'Xbox', 'Xbox One'],
    ['PlayStation 3', 'PlayStation', 'PS3'],
    ['Xbox 360', 'Xbox', 'Xbox 360'],
    ['PlayStation 2', 'PlayStation', 'PS2'],
    ['Nintendo 3DS', 'Nintendo', 'Nintendo 3DS'],
    ['New Nintendo 3DS', 'Nintendo', 'New Nintendo 3DS'],
    ['Wii', 'Nintendo', 'Wii'],
    ['Wii U', 'Nintendo', 'Wii U'],
    ['Nintendo DS', 'Nintendo', 'Nintendo DS'],
    ['PlayStation Vita', 'PlayStation', 'PS Vita'],
    ['PlayStation Portable', 'PlayStation', 'PSP'],
    ['Nintendo GameCube', 'Nintendo', 'GameCube'],
    ['PlayStation', 'PlayStation', 'PS1'],
    ['Xbox', 'Xbox', 'Xbox'],
    ['Nintendo 64', 'Nintendo', 'Nintendo 64'],
    ['Super Nintendo Entertainment System', 'Nintendo', 'SNES'],
    ['Super Famicom', 'Nintendo', 'Super Famicom'],
    ['Game Boy Advance', 'Nintendo', 'Game Boy Advance'],
    ['Sega Mega Drive/Genesis', 'Sega', 'Mega Drive'],
    ['Dreamcast', 'Sega', 'Dreamcast'],
    ['Sega Saturn', 'Sega', 'Sega Saturn'],
    ['Nintendo Entertainment System', 'Nintendo', 'NES'],
    ['Game Boy Color', 'Nintendo', 'Game Boy Color'],
    ['Game Boy', 'Nintendo', 'Game Boy'],
    ['Sega Master System', 'Sega', 'Master System'],
    ['TurboGrafx-16/PC Engine', 'NEC', 'PC Engine'],
    ['Neo Geo AES', 'SNK', 'Neo Geo AES'],
    ['Neo Geo CD', 'SNK', 'Neo Geo CD'],
    ['PlayStation VR2', 'PlayStation', 'PS5 (PS VR2)'],
    ['PlayStation VR', 'PlayStation', 'PS4 (PS VR)'],
  ];

  function sugestaoFisicaBR(fisica, plataformasFiltro = []) {
    if (!fisica || !fisica.length) return null;
    const disponiveis = new Set(fisica);
    if (plataformasFiltro && plataformasFiltro.length) {
      const preferidas = new Set(plataformasFiltro);
      for (const [original, plataforma, consoleNome] of CONSOLES_BR) {
        if (disponiveis.has(original) && preferidas.has(original)) {
          return { plataforma, console: consoleNome, original };
        }
      }
    }
    for (const [original, plataforma, consoleNome] of CONSOLES_BR) {
      if (disponiveis.has(original)) {
        return { plataforma, console: consoleNome, original };
      }
    }
    return { plataforma: fisica[0], console: fisica[0], original: fisica[0] };
  }

  function indexar(jogos) {
    return jogos.map(jogo => {
      const versoes = jogo.edicoes.length ? jogo.edicoes : [jogo];
      const juntar = chave => [...new Set(versoes.flatMap(v => v[chave] || []))].sort(alfabeto.compare);
      const fisica = juntar('fisica');
      const generos = juntar('generos'), empresas = juntar('empresas');
      const plataformas = [...new Set([...juntar('plataformas'), ...fisica])].sort(alfabeto.compare);
      const ptbr = versoes.some(v => v.ptbr === 'dublagem')
        ? 'dublagem'
        : (versoes.some(v => v.ptbr === 'legenda') ? 'legenda' : '');
      const fisicaSemPtbr = versoes.some(v => Boolean(v.fisicaSemPtbr));
      const sugestaoBR = sugestaoFisicaBR(fisica);
      const nomes = versoes.flatMap(v => [v.titulo + ' ' + v.ano, ...(v.incluidas || []).map(e => e.titulo)]).map(normalizar);
      const anos = versoes.map(v => Number(v.ano)).filter(a => a > 0);
      const anoInicial = anos.length ? Math.min(...anos) : null;
      const anoFinal = anos.length ? Math.max(...anos) : null;
      const extrasTexto = [
        ptbr === 'dublagem' ? 'dublado dublagem legendado legenda ptbr pt-br portugues' : '',
        ptbr === 'legenda' ? 'legendado legenda ptbr pt-br portugues' : '',
        fisica.length ? 'midia fisica fisico disco cartucho' : '',
        sugestaoBR ? sugestaoBR.plataforma + ' ' + sugestaoBR.console : '',
      ];
      const outros = normalizar([...generos, ...generos.map(generoPt), ...plataformas,
        ...plataformas.map(p => siglas[p] || ''), ...empresas, ...extrasTexto].join(' '));
      const principal = normalizar(jogo.titulo + ' ' + jogo.ano);
      const numeroEdicoes = versoes.reduce((s, v) => s + 1 + (v.incluidas?.length || 0), 0);
      return { jogo, generos, plataformas, empresas, fisica, fisicaSemPtbr, ptbr, sugestaoBR, anoInicial, anoFinal, numeroEdicoes, nomes,
        principal, outros, texto: nomes.join(' ') + ' ' + outros, estudios: normalizar(empresas.join(' ')) };
    });
  }

  const porAno = (a, b, sentido) => {
    if (a.anoInicial == null) return b.anoInicial == null ? 0 : 1;
    if (b.anoInicial == null) return -1;
    return sentido * (a.anoInicial - b.anoInicial);
  };
  const ordens = {
    nota: (a, b) => a.jogo.colocacao - b.jogo.colocacao,
    votos: (a, b) => b.jogo.votos - a.jogo.votos,
    confianca: (a, b) => b.jogo.conf - a.jogo.conf,
    recente: (a, b) => porAno(a, b, -1),
    antigo: (a, b) => porAno(a, b, 1),
    nome: (a, b) => alfabeto.compare(a.jogo.titulo, b.jogo.titulo),
  };

  function selecionar(catalogo, f) {
    const palavras = termos(f.q), estudio = termos(f.empresa);
    const tem = (opcoes, valores) => !opcoes.length || opcoes.some(v => valores.includes(v));
    const resultados = catalogo.filter(item => {
      const { jogo, anoInicial } = item;
      const platsAlvo = f.fisica === 'sim' ? item.fisica : item.plataformas;
      return (!f.q.trim() || (palavras.length && contem(item.texto, palavras))) &&
        contem(item.estudios, estudio) && tem(f.genero, item.generos) && tem(f.plataforma, platsAlvo) &&
        (!f.de || (anoInicial !== null && anoInicial >= Number(f.de))) &&
        (!f.ate || (anoInicial !== null && anoInicial <= Number(f.ate))) &&
        jogo.votos >= Number(f.votos) && jogo.nota >= Number(f.nota) && jogo.conf * 100 >= Number(f.confianca) &&
        (!f.ptbr || (f.ptbr === 'legenda' && (item.ptbr === 'legenda' || item.ptbr === 'dublagem')) || (f.ptbr === 'dublagem' && item.ptbr === 'dublagem')) &&
        (!f.fisica || (f.fisica === 'sim' && item.fisica.length > 0 && (!f.ptbr || !item.fisicaSemPtbr)) || (f.fisica === 'nao' && item.fisica.length === 0)) &&
        (!f.top || jogo.colocacao <= Number(f.top)) &&
        (!f.tipo || (f.tipo === 'remake' && jogo.remake) || (f.tipo === 'edicoes' && item.numeroEdicoes > 1));
    });
    const comparar = ordens[f.ordem] || ordens.nota;
    return resultados.sort((a, b) => comparar(a, b) || a.jogo.colocacao - b.jogo.colocacao);
  }

  function abrirEdicoes(item, consulta) {
    const letras = termos(consulta);
    return letras.length > 0 && !contem(item.principal + ' ' + item.outros, letras) &&
      item.nomes.some(n => contem(n + ' ' + item.outros, letras));
  }

  function contagens(catalogo, f, dimensao) {
    const campo = dimensao === 'genero' ? 'generos' : (f.fisica === 'sim' ? 'fisica' : 'plataformas');
    const mapa = new Map();
    const candidatos = selecionar(catalogo, { ...f, [dimensao]: [], ordem: 'nota' });
    for (const item of candidatos) {
      for (const valor of item[campo]) mapa.set(valor, (mapa.get(valor) || 0) + 1);
    }
    return mapa;
  }

  const api = { indexar, selecionar, abrirEdicoes, generoPt, contagens, sugestaoFisicaBR };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Catalogo = api;
})(this);
