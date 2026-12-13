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

  // Ordem de prioridade para compra de mídia física no Brasil:
  // 1) Nintendo Switch 2 e Switch (preferência portátil/híbrida + fácil de comprar no Brasil + consoles próprios)
  // 2) PS3, PS2 e PS1 (consoles próprios com leitor de mídia física + mercado usado farto no Brasil)
  // 3) Demais portáteis/consoles Nintendo
  // 4) Demais consoles por facilidade de encontrar mídia física no Brasil (PS4 > PS5 > Xbox 360 > Xbox One/Series > outros)
  const CONSOLES_BR = [
    ['Nintendo Switch 2', 'Nintendo', 'Nintendo Switch 2'],
    ['Nintendo Switch', 'Nintendo', 'Nintendo Switch'],
    ['PlayStation 3', 'PlayStation', 'PS3'],
    ['PlayStation 2', 'PlayStation', 'PS2'],
    ['PlayStation', 'PlayStation', 'PS1'],
    ['Nintendo 3DS', 'Nintendo', 'Nintendo 3DS'],
    ['New Nintendo 3DS', 'Nintendo', 'New Nintendo 3DS'],
    ['Nintendo DS', 'Nintendo', 'Nintendo DS'],
    ['Wii', 'Nintendo', 'Wii'],
    ['Wii U', 'Nintendo', 'Wii U'],
    ['Game Boy Advance', 'Nintendo', 'Game Boy Advance'],
    ['Nintendo GameCube', 'Nintendo', 'GameCube'],
    ['Nintendo 64', 'Nintendo', 'Nintendo 64'],
    ['Super Nintendo Entertainment System', 'Nintendo', 'SNES'],
    ['Super Famicom', 'Nintendo', 'Super Famicom'],
    ['Nintendo Entertainment System', 'Nintendo', 'NES'],
    ['Game Boy Color', 'Nintendo', 'Game Boy Color'],
    ['Game Boy', 'Nintendo', 'Game Boy'],
    ['PlayStation 4', 'PlayStation', 'PS4'],
    ['PlayStation 5', 'PlayStation', 'PS5'],
    ['Xbox 360', 'Xbox', 'Xbox 360'],
    ['Xbox One', 'Xbox', 'Xbox One'],
    ['Xbox Series X|S', 'Xbox', 'Xbox Series X'],
    ['Xbox', 'Xbox', 'Xbox'],
    ['PlayStation Vita', 'PlayStation', 'PS Vita'],
    ['PlayStation Portable', 'PlayStation', 'PSP'],
    ['Sega Mega Drive/Genesis', 'Sega', 'Mega Drive'],
    ['Dreamcast', 'Sega', 'Dreamcast'],
    ['Sega Saturn', 'Sega', 'Sega Saturn'],
    ['Sega Master System', 'Sega', 'Master System'],
    ['TurboGrafx-16/PC Engine', 'NEC', 'PC Engine'],
    ['Neo Geo AES', 'SNK', 'Neo Geo AES'],
    ['Neo Geo CD', 'SNK', 'Neo Geo CD'],
    ['PlayStation VR2', 'PlayStation', 'PS5 (PS VR2)'],
    ['PlayStation VR', 'PlayStation', 'PS4 (PS VR)'],
  ];

  const MEUS_CONSOLES_FISICOS = new Set([
    'Nintendo Switch 2', 'Nintendo Switch', 'PlayStation 3', 'PlayStation 2',
  ]);

  const CONSOLES_NINTENDO = new Set(
    CONSOLES_BR.filter(([, familia]) => familia === 'Nintendo').map(([original]) => original)
  );

  function escolherConsole(lista, plataformasFiltro = [], acervo = '') {
    if (!lista || !lista.length) return null;
    let candidatos = lista;
    if (acervo === 'meus') candidatos = candidatos.filter(c => MEUS_CONSOLES_FISICOS.has(c));
    else if (acervo === 'nintendo') candidatos = candidatos.filter(c => CONSOLES_NINTENDO.has(c));
    if (!candidatos.length) return null;

    const disponiveis = new Set(candidatos);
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
    return { plataforma: candidatos[0], console: candidatos[0], original: candidatos[0] };
  }

  function sugestaoFisicaBR(fisicaCompleta, plataformasFiltro = [], fisicaDownload = [], modoFisica = 'completa', acervo = '', fisicaIncerta = []) {
    const completa = Array.isArray(fisicaCompleta) ? fisicaCompleta : [];
    const parcial = Array.isArray(fisicaDownload) ? fisicaDownload : [];
    const incerta = Array.isArray(fisicaIncerta) ? fisicaIncerta : [];
    if (modoFisica === 'download') {
      const escolha = escolherConsole(parcial, plataformasFiltro, acervo);
      return escolha ? { ...escolha, tipoMidia: 'download' } : null;
    }
    if (modoFisica === 'incerta') {
      const escolha = escolherConsole(incerta, plataformasFiltro, acervo);
      return escolha ? { ...escolha, tipoMidia: 'incerta' } : null;
    }
    if (plataformasFiltro && plataformasFiltro.length) {
      const selecionadaCompleta = escolherConsole(completa.filter(p => plataformasFiltro.includes(p)), [], acervo);
      if (selecionadaCompleta) return { ...selecionadaCompleta, tipoMidia: 'completa' };
      if (modoFisica !== 'completa' && modoFisica !== 'sim') {
        const selecionadaParcial = escolherConsole(parcial.filter(p => plataformasFiltro.includes(p)), [], acervo);
        if (selecionadaParcial) return { ...selecionadaParcial, tipoMidia: 'download' };
        const selecionadaIncerta = escolherConsole(incerta.filter(p => plataformasFiltro.includes(p)), [], acervo);
        if (selecionadaIncerta) return { ...selecionadaIncerta, tipoMidia: 'incerta' };
      }
    }
    const escolhaCompleta = escolherConsole(completa, plataformasFiltro, acervo);
    if (escolhaCompleta) return { ...escolhaCompleta, tipoMidia: 'completa' };
    if (modoFisica !== 'completa' && modoFisica !== 'sim') {
      const escolhaParcial = escolherConsole(parcial, plataformasFiltro, acervo);
      if (escolhaParcial) return { ...escolhaParcial, tipoMidia: 'download' };
      const escolhaIncerta = escolherConsole(incerta, plataformasFiltro, acervo);
      if (escolhaIncerta) return { ...escolhaIncerta, tipoMidia: 'incerta' };
    }
    return null;
  }

  function indexar(jogos) {
    return jogos.map(jogo => {
      const versoes = jogo.edicoes.length ? jogo.edicoes : [jogo];
      const juntar = chave => [...new Set(versoes.flatMap(v => v[chave] || []))].sort(alfabeto.compare);
      const fisica = juntar('fisica');
      const fisicaDownload = juntar('fisicaDownload').filter(c => !fisica.includes(c));
      const fisicaIncerta = juntar('fisicaIncerta').filter(c => !fisica.includes(c) && !fisicaDownload.includes(c));
      const fisicaTodas = [...new Set([...fisica, ...fisicaDownload, ...fisicaIncerta])].sort(alfabeto.compare);
      const generos = juntar('generos'), empresas = juntar('empresas');
      const plataformas = [...new Set([...juntar('plataformas'), ...fisicaTodas])].sort(alfabeto.compare);
      const ptbr = versoes.some(v => v.ptbr === 'dublagem')
        ? 'dublagem'
        : (versoes.some(v => v.ptbr === 'legenda') ? 'legenda' : '');
      const fisicaSemPtbr = versoes.some(v => Boolean(v.fisicaSemPtbr));
      const sugestaoBR = sugestaoFisicaBR(fisica, [], fisicaDownload, 'qualquer', '', fisicaIncerta);
      const nomes = versoes.flatMap(v => [v.titulo + ' ' + v.ano, ...(v.incluidas || []).map(e => e.titulo)]).map(normalizar);
      const anos = versoes.map(v => Number(v.ano)).filter(a => a > 0);
      const anoInicial = anos.length ? Math.min(...anos) : null;
      const anoFinal = anos.length ? Math.max(...anos) : null;
      const extrasTexto = [
        ptbr === 'dublagem' ? 'dublado dublagem legendado legenda ptbr pt-br portugues' : '',
        ptbr === 'legenda' ? 'legendado legenda ptbr pt-br portugues' : '',
        fisica.length ? 'midia fisica completa fisico disco cartucho' : '',
        fisicaDownload.length ? 'midia fisica key card game-key download codigo' : '',
        fisicaIncerta.length ? 'midia fisica formato nao confirmado' : '',
        sugestaoBR ? sugestaoBR.plataforma + ' ' + sugestaoBR.console : '',
      ];
      const outros = normalizar([...generos, ...generos.map(generoPt), ...plataformas,
        ...plataformas.map(p => siglas[p] || ''), ...empresas, ...extrasTexto].join(' '));
      const principal = normalizar(jogo.titulo + ' ' + jogo.ano);
      const numeroEdicoes = versoes.reduce((s, v) => s + 1 + (v.incluidas?.length || 0), 0);
      return { jogo, generos, plataformas, empresas, fisica, fisicaDownload, fisicaIncerta, fisicaTodas, fisicaSemPtbr, ptbr, sugestaoBR,
        anoInicial, anoFinal, numeroEdicoes, nomes, principal, outros,
        texto: nomes.join(' ') + ' ' + outros, estudios: normalizar(empresas.join(' ')) };
    });
  }

  function contarPlataformas(catalogo) {
    const contagem = new Map();
    for (const item of catalogo) {
      for (const plataforma of item.plataformas) {
        contagem.set(plataforma, (contagem.get(plataforma) || 0) + 1);
      }
    }
    return contagem;
  }

  function plataformasPorTamanho(catalogo) {
    const contagem = contarPlataformas(catalogo);
    return [...contagem.keys()].sort((a, b) =>
      contagem.get(b) - contagem.get(a) || alfabeto.compare(a, b)
    );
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

  function plataformasAlvo(item, modoFisica, acervo = '') {
    let base = item.plataformas;
    if (modoFisica === 'completa' || modoFisica === 'sim') base = item.fisica;
    else if (modoFisica === 'qualquer') base = item.fisicaTodas;
    else if (modoFisica === 'download') base = item.fisicaDownload;
    else if (modoFisica === 'incerta') base = item.fisicaIncerta;
    else if (acervo) base = item.fisicaTodas;
    if (acervo === 'meus') return base.filter(c => MEUS_CONSOLES_FISICOS.has(c));
    if (acervo === 'nintendo') return base.filter(c => CONSOLES_NINTENDO.has(c));
    return base;
  }

  function selecionar(catalogo, f) {
    const palavras = termos(f.q), estudio = termos(f.empresa);
    const modoFisica = f.fisica === 'sim' ? 'completa' : (f.fisica || '');
    const acervo = f.acervo || '';
    const tem = (opcoes, valores) => !opcoes.length || opcoes.some(v => valores.includes(v));
    const resultados = catalogo.filter(item => {
      const { jogo, anoInicial } = item;
      const platsAlvo = plataformasAlvo(item, modoFisica, acervo);
      const passaAcervo = !acervo || platsAlvo.length > 0;
      const passaFisica = !modoFisica ||
        (modoFisica === 'completa' && item.fisica.length > 0 && (!f.ptbr || !item.fisicaSemPtbr)) ||
        (modoFisica === 'qualquer' && item.fisicaTodas.length > 0 && (!f.ptbr || !item.fisicaSemPtbr || item.fisicaDownload.length > 0)) ||
        (modoFisica === 'download' && item.fisicaDownload.length > 0) ||
        (modoFisica === 'incerta' && item.fisicaIncerta.length > 0) ||
        (modoFisica === 'nao' && item.fisicaTodas.length === 0);

      return (!f.q.trim() || (palavras.length && contem(item.texto, palavras))) &&
        contem(item.estudios, estudio) && tem(f.genero, item.generos) && tem(f.plataforma, platsAlvo) &&
        passaAcervo && passaFisica &&
        (!f.de || (anoInicial !== null && anoInicial >= Number(f.de))) &&
        (!f.ate || (anoInicial !== null && anoInicial <= Number(f.ate))) &&
        jogo.votos >= Number(f.votos) && jogo.nota >= Number(f.nota) && jogo.conf * 100 >= Number(f.confianca) &&
        (!f.ptbr || (f.ptbr === 'legenda' && (item.ptbr === 'legenda' || item.ptbr === 'dublagem')) || (f.ptbr === 'dublagem' && item.ptbr === 'dublagem')) &&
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
    const modoFisica = f.fisica === 'sim' ? 'completa' : (f.fisica || '');
    const acervo = f.acervo || '';
    const mapa = new Map();
    const candidatos = selecionar(catalogo, { ...f, [dimensao]: [], ordem: 'nota' });
    for (const item of candidatos) {
      const valores = dimensao === 'genero' ? item.generos : plataformasAlvo(item, modoFisica, acervo);
      for (const valor of valores) mapa.set(valor, (mapa.get(valor) || 0) + 1);
    }
    return mapa;
  }

  const api = { indexar, selecionar, abrirEdicoes, generoPt, contagens, sugestaoFisicaBR, contarPlataformas, plataformasPorTamanho };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Catalogo = api;
})(this);
