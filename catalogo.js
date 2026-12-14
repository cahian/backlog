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

  // Prioriza a edição Nintendo mais recente que foi identificada para o jogo.
  const CONSOLES_NINTENDO_ORDEM = [
    ['Nintendo Switch 2', 'Nintendo', 'Nintendo Switch 2'],
    ['Nintendo Switch', 'Nintendo', 'Nintendo Switch'],
    ['New Nintendo 3DS', 'Nintendo', 'New Nintendo 3DS'],
    ['Nintendo 3DS', 'Nintendo', 'Nintendo 3DS'],
    ['Nintendo DSi', 'Nintendo', 'Nintendo DSi'],
    ['Nintendo DS', 'Nintendo', 'Nintendo DS'],
    ['Wii U', 'Nintendo', 'Wii U'],
    ['Wii', 'Nintendo', 'Wii'],
    ['Pokemon Mini', 'Nintendo', 'Pokemon Mini'],
    ['Nintendo GameCube', 'Nintendo', 'GameCube'],
    ['Game Boy Advance', 'Nintendo', 'Game Boy Advance'],
    ['64DD', 'Nintendo', 'Nintendo 64DD'],
    ['Game Boy Color', 'Nintendo', 'Game Boy Color'],
    ['Nintendo 64', 'Nintendo', 'Nintendo 64'],
    ['Nintendo Virtual Boy', 'Nintendo', 'Virtual Boy'],
    ['Satellaview', 'Nintendo', 'Satellaview'],
    ['Super Nintendo Entertainment System', 'Nintendo', 'SNES'],
    ['Super Famicom', 'Nintendo', 'Super Famicom'],
    ['Game Boy', 'Nintendo', 'Game Boy'],
    ['Family Computer Disk System', 'Nintendo', 'Famicom Disk System'],
    ['Nintendo Entertainment System', 'Nintendo', 'NES'],
    ['Family Computer', 'Nintendo', 'Famicom'],
    ['Game & Watch', 'Nintendo', 'Game & Watch'],
  ];

  const CONSOLES_NINTENDO = new Set(CONSOLES_NINTENDO_ORDEM.map(([original]) => original));
  const PLATAFORMAS_PC = ['Windows PC', 'Mac', 'Linux', 'SteamVR'];
  const PC_SET = new Set(PLATAFORMAS_PC);

  function escolherNintendo(lista, plataformasFiltro = []) {
    if (!lista || !lista.length) return null;
    const disponiveis = new Set(lista.filter(c => CONSOLES_NINTENDO.has(c)));
    if (!disponiveis.size) return null;
    if (plataformasFiltro && plataformasFiltro.length) {
      const preferidas = new Set(plataformasFiltro);
      for (const [original, plataforma, consoleNome] of CONSOLES_NINTENDO_ORDEM) {
        if (disponiveis.has(original) && preferidas.has(original)) {
          return escolhaNintendo(original, plataforma, consoleNome, disponiveis);
        }
      }
    }
    for (const [original, plataforma, consoleNome] of CONSOLES_NINTENDO_ORDEM) {
      if (disponiveis.has(original)) {
        return escolhaNintendo(original, plataforma, consoleNome, disponiveis);
      }
    }
    return null;
  }

  function escolhaNintendo(original, plataforma, consoleNome, disponiveis) {
    if (original === 'Nintendo Switch' && !disponiveis.has('Nintendo Switch 2')) {
      return { plataforma, console: 'Nintendo Switch 2', original, retrocompativel: true };
    }
    return { plataforma, console: consoleNome, original, retrocompativel: false };
  }

  function temConsoleNintendo(jogo) {
    const versoes = jogo.edicoes && jogo.edicoes.length ? jogo.edicoes : [jogo];
    return versoes.some(versao => (versao.plataformas || []).some(plataforma => CONSOLES_NINTENDO.has(plataforma)));
  }

  // Sugestão focada em Nintendo primeiro (mídia física completa só Nintendo; se Key Card/digital, indica digital Nintendo),
  // e se o jogo não existir em nenhum console da Nintendo, sugere PC (digital). Nunca sugere mídia física de PlayStation/Xbox.
  function sugestaoOndeJogar(item, plataformasFiltro = [], modoFisica = '', acervo = '') {
    const modo = modoFisica === 'sim' ? 'completa' : (modoFisica || '');
    const fisNint = item.fisicaNintendo || [];
    const downNint = item.downloadNintendo || [];
    const incNint = item.incertaNintendo || [];
    const todasNint = item.consolesNintendo || [];

    if (todasNint.length && acervo !== 'pc') {
      const disponiveis = modo === 'completa' ? fisNint
        : modo === 'download' ? downNint
          : modo === 'incerta' ? incNint
            : todasNint;
      const escolha = escolherNintendo(disponiveis, plataformasFiltro);
      if (!escolha) return null;
      const formato = modo === 'completa' ? 'fisica'
        : modo === 'download' ? 'download'
          : modo === 'incerta' ? 'incerta'
            : fisNint.includes(escolha.original) ? 'fisica'
              : downNint.includes(escolha.original) ? 'download'
                : incNint.includes(escolha.original) ? 'incerta'
                  : 'desconhecida';
      if (modo === 'nao' && formato !== 'desconhecida') return null;
      return { ...escolha, formato, tipoMidia: formato };
    }

    // Não existe em nenhum console Nintendo -> sugere PC (sempre digital)
    if (!todasNint.length && item.temPC && acervo !== 'nintendo' && (!modo || modo === 'nao')) {
      const original = item.plataformas.find(p => PC_SET.has(p)) || 'Windows PC';
      return { plataforma: 'PC', console: 'PC', original, formato: 'digital', tipoMidia: 'digital' };
    }

    return null;
  }

  // Compatibilidade com chamadas diretas para sugestão física (somente Nintendo)
  function sugestaoFisicaBR(fisicaCompleta, plataformasFiltro = [], fisicaDownload = [], modoFisica = 'completa', acervo = '', fisicaIncerta = []) {
    const completa = (Array.isArray(fisicaCompleta) ? fisicaCompleta : []).filter(c => CONSOLES_NINTENDO.has(c));
    const parcial = (Array.isArray(fisicaDownload) ? fisicaDownload : []).filter(c => CONSOLES_NINTENDO.has(c));
    const incerta = (Array.isArray(fisicaIncerta) ? fisicaIncerta : []).filter(c => CONSOLES_NINTENDO.has(c));
    const item = {
      fisicaNintendo: completa,
      downloadNintendo: parcial,
      incertaNintendo: incerta,
      consolesNintendo: [...new Set([...completa, ...parcial, ...incerta])],
      temPC: false,
      plataformas: [],
    };
    return sugestaoOndeJogar(item, plataformasFiltro, modoFisica || 'completa', acervo);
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
      const consolesNintendo = plataformas.filter(c => CONSOLES_NINTENDO.has(c));
      const fisicaNintendo = fisica.filter(c => CONSOLES_NINTENDO.has(c));
      const downloadNintendo = fisicaDownload.filter(c => CONSOLES_NINTENDO.has(c));
      const incertaNintendo = fisicaIncerta.filter(c => CONSOLES_NINTENDO.has(c));
      const fisicaNintendoTodas = [...new Set([...fisicaNintendo, ...downloadNintendo, ...incertaNintendo])].sort(alfabeto.compare);
      const temNintendo = consolesNintendo.length > 0;
      const temPC = plataformas.some(p => PC_SET.has(p));
      const ptbr = versoes.some(v => v.ptbr === 'dublagem')
        ? 'dublagem'
        : (versoes.some(v => v.ptbr === 'legenda') ? 'legenda' : '');
      const fisicaSemPtbr = versoes.some(v => Boolean(v.fisicaSemPtbr));
      const baseItem = {
        plataformas, consolesNintendo, fisicaNintendo, downloadNintendo, incertaNintendo,
        fisicaNintendoTodas, temNintendo, temPC,
      };
      const sugestaoBR = sugestaoOndeJogar(baseItem, [], '', 'nintendo_pc');
      const nomes = versoes.flatMap(v => [v.titulo + ' ' + v.ano, ...(v.incluidas || []).map(e => e.titulo)]).map(normalizar);
      const anos = versoes.map(v => Number(v.ano)).filter(a => a > 0);
      const anoInicial = anos.length ? Math.min(...anos) : null;
      const anoFinal = anos.length ? Math.max(...anos) : null;
      const extrasTexto = [
        ptbr === 'dublagem' ? 'dublado dublagem legendado legenda ptbr pt-br portugues' : '',
        ptbr === 'legenda' ? 'legendado legenda ptbr pt-br portugues' : '',
        fisicaNintendo.length ? 'midia fisica completa fisico cartucho nintendo' : '',
        downloadNintendo.length ? 'midia fisica key card game-key download codigo nintendo' : '',
        incertaNintendo.length ? 'midia fisica formato nao confirmado' : '',
        sugestaoBR ? sugestaoBR.plataforma + ' ' + sugestaoBR.console : '',
      ];
      const outros = normalizar([...generos, ...generos.map(generoPt), ...plataformas,
        ...plataformas.map(p => siglas[p] || ''), ...empresas, ...extrasTexto].join(' '));
      const principal = normalizar(jogo.titulo + ' ' + jogo.ano);
      const numeroEdicoes = versoes.reduce((s, v) => s + 1 + (v.incluidas?.length || 0), 0);
      return {
        jogo, generos, plataformas, empresas, fisica, fisicaDownload, fisicaIncerta, fisicaTodas,
        consolesNintendo, fisicaNintendo, downloadNintendo, incertaNintendo, fisicaNintendoTodas,
        temNintendo, temPC, fisicaSemPtbr, ptbr, sugestaoBR,
        anoInicial, anoFinal, numeroEdicoes, nomes, principal, outros,
        texto: nomes.join(' ') + ' ' + outros, estudios: normalizar(empresas.join(' ')),
      };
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
    if (modoFisica === 'completa' || modoFisica === 'sim') base = item.fisicaNintendo;
    else if (modoFisica === 'qualquer') base = item.fisicaNintendoTodas;
    else if (modoFisica === 'download') base = item.downloadNintendo;
    else if (modoFisica === 'incerta') base = item.incertaNintendo;

    if (acervo === 'nintendo') return base.filter(c => CONSOLES_NINTENDO.has(c));
    if (acervo === 'pc') return item.temNintendo ? [] : base.filter(c => PC_SET.has(c));
    if (acervo === 'nintendo_pc') return base.filter(c => CONSOLES_NINTENDO.has(c) || PC_SET.has(c));
    return base;
  }

  function selecionar(catalogo, f) {
    const palavras = termos(f.q), estudio = termos(f.empresa);
    const modoFisica = f.fisica === 'sim' ? 'completa' : (f.fisica || '');
    const acervo = f.acervo === 'meus' ? 'nintendo_pc' : (f.acervo || '');
    const tem = (opcoes, valores) => !opcoes.length || opcoes.some(v => valores.includes(v));
    const resultados = catalogo.filter(item => {
      const { jogo, anoInicial } = item;
      const platsAlvo = plataformasAlvo(item, modoFisica, acervo);
      const passaAcervo = !acervo ||
        (acervo === 'nintendo_pc' && (item.temNintendo || item.temPC)) ||
        (acervo === 'nintendo' && item.temNintendo) ||
        (acervo === 'pc' && !item.temNintendo && item.temPC);
      const passaFisica = !modoFisica ||
        (modoFisica === 'completa' && item.fisicaNintendo.length > 0 && (!f.ptbr || !item.fisicaSemPtbr)) ||
        (modoFisica === 'qualquer' && item.fisicaNintendoTodas.length > 0 && (!f.ptbr || !item.fisicaSemPtbr || item.downloadNintendo.length > 0)) ||
        (modoFisica === 'download' && item.downloadNintendo.length > 0) ||
        (modoFisica === 'incerta' && item.incertaNintendo.length > 0) ||
        (modoFisica === 'nao' && item.fisicaNintendoTodas.length === 0);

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
    const acervo = f.acervo === 'meus' ? 'nintendo_pc' : (f.acervo || '');
    const mapa = new Map();
    const candidatos = selecionar(catalogo, { ...f, [dimensao]: [], ordem: 'nota' });
    for (const item of candidatos) {
      const valores = dimensao === 'genero' ? item.generos : plataformasAlvo(item, modoFisica, acervo);
      for (const valor of valores) mapa.set(valor, (mapa.get(valor) || 0) + 1);
    }
    return mapa;
  }

  const api = {
    indexar, selecionar, abrirEdicoes, generoPt, contagens,
    sugestaoOndeJogar, sugestaoFisicaBR, contarPlataformas, plataformasPorTamanho, temConsoleNintendo,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Catalogo = api;
})(this);
