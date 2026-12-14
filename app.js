const el = id => document.getElementById(id);
const inteiro = new Intl.NumberFormat('pt-BR');
const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const fator = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function linkPara(edicao) {
  const link = document.createElement('a');
  link.href = edicao.url;
  link.textContent = edicao.titulo;
  return link;
}

function mostrarEdicoes(detalhes, versoes, abrir) {
  const incluidas = versoes.reduce((n, v) => n + (v.incluidas?.length || 0), 0);
  if (versoes.length === 1 && !incluidas) return;
  const total = versoes.length + incluidas;
  detalhes.querySelector('summary').textContent = 'Ver ' + total + ' edições';
  const lista = detalhes.querySelector('ul');
  for (const versao of versoes) {
    const li = document.createElement('li');
    const dados = document.createElement('small');
    const origens = [
      versao.posFonte ? 'Top Rated geral nº ' + versao.posFonte : '',
      versao.posNintendoFonte ? 'Top Rated Nintendo nº ' + versao.posNintendoFonte : '',
    ].filter(Boolean);
    dados.textContent = [versao.ano, 'nota ' + decimal.format(versao.nota), inteiro.format(versao.votos) + ' votos', ...origens].filter(Boolean).join(' · ');
    li.append(linkPara(versao), dados);
    if (versao.incluidas?.length) {
      const legenda = document.createElement('small');
      legenda.append('Estes votos já incluem ');
      versao.incluidas.forEach((edicao, i) => {
        if (i) legenda.append(i === versao.incluidas.length - 1 ? ' e ' : ', ');
        legenda.append(linkPara(edicao));
      });
      li.append(legenda);
    }
    lista.append(li);
  }
  detalhes.hidden = false;
  detalhes.open = abrir;
}

function linha(ficha, abrir, contextoFiltro = {}) {
  const {
    jogo, generos, plataformas, empresas, fisicaNintendo, downloadNintendo, incertaNintendo,
    fisicaSemPtbr, ptbr, anoInicial, anoFinal,
  } = ficha;
  const { plataformasAtivas = [], ptbrAtivo = '', fisicaAtiva = '', acervoAtivo = 'nintendo_pc' } = contextoFiltro;
  const item = el('linha').content.cloneNode(true);
  item.querySelector('li').value = jogo.colocacao;
  item.querySelector('.posicao').textContent = jogo.colocacao;
  const link = item.querySelector('.titulo');
  link.href = jogo.url;
  link.textContent = jogo.titulo;
  const capa = item.querySelector('.capa');
  if (jogo.capa) {
    if (jogo.colocacao <= 3) capa.loading = 'eager';
    if (jogo.colocacao === 1) capa.fetchPriority = 'high';
    if (jogo.capa.includes('/t_cover_big/')) {
      capa.sizes = '(max-width: 640px) 46px, 60px';
      capa.srcset = jogo.capa.replace('/t_cover_big/', '/t_cover_small/') + ' 90w, ' + jogo.capa + ' 264w';
    }
    capa.src = jogo.capa;
    capa.hidden = false;
  }
  const periodo = anoInicial === anoFinal ? anoInicial : anoInicial + '–' + anoFinal;
  item.querySelector('.ano').textContent = [periodo, jogo.remake ? 'Remake' : ''].filter(Boolean).join(' · ');

  const sugestao = Catalogo.sugestaoOndeJogar(ficha, plataformasAtivas, fisicaAtiva, acervoAtivo);
  const selos = item.querySelector('.selos');
  if (ptbr) {
    const seloPt = document.createElement('span');
    seloPt.className = 'selo selo-ptbr' + (ptbr === 'dublagem' ? ' selo-dublado' : '');
    seloPt.textContent = ptbr === 'dublagem' ? 'Dublado PT-BR' : 'Legendado PT-BR';
    selos.append(seloPt);
  }
  if (sugestao && (!fisicaSemPtbr || !ptbrAtivo || sugestao.formato !== 'fisica')) {
    const ehFisica = sugestao.formato === 'fisica';
    const ehDownload = sugestao.formato === 'download';
    const ehIncerta = sugestao.formato === 'incerta';
    const ehDesconhecida = sugestao.formato === 'desconhecida';
    const ehPC = sugestao.plataforma === 'PC';
    const seloCompra = document.createElement('span');
    seloCompra.className = 'selo selo-compra'
      + (ehDownload ? ' selo-download' : '')
      + (ehIncerta || ehDesconhecida ? ' selo-aviso' : '')
      + (ehPC ? ' selo-pc' : (sugestao.formato === 'digital' ? ' selo-digital' : ''));
    const rotulo = document.createElement('span');
    rotulo.className = 'selo-rotulo';
    rotulo.textContent = ehFisica
      ? 'Física completa:'
      : (ehDownload ? 'Física c/ download:' : (ehIncerta ? 'Formato a confirmar:' : (ehDesconhecida ? 'Física não confirmada:' : 'Digital:')));
    const plat = document.createElement('strong');
    plat.textContent = sugestao.plataforma;
    const partesTip = [];
    const outrosCompletos = fisicaNintendo.filter(p => p !== sugestao.original);
    if (outrosCompletos.length) partesTip.push('Mídia física completa Nintendo também em: ' + outrosCompletos.join(', '));
    if (downloadNintendo.length) partesTip.push('Edição Nintendo que exige download/Key Card em: ' + downloadNintendo.join(', '));
    if (incertaNintendo.length) partesTip.push('Formato físico Nintendo não confirmado em: ' + incertaNintendo.join(', '));
    if (partesTip.length) seloCompra.title = partesTip.join(' · ');
    if (sugestao.retrocompativel) {
      seloCompra.title = [seloCompra.title, 'Versão Nintendo Switch executada por retrocompatibilidade no Switch 2; confirme o título na lista oficial de compatibilidade antes de comprar.'].filter(Boolean).join(' · ');
    }
    if (ehPC) {
      seloCompra.append(rotulo, ' ', plat);
    } else {
      const seta = document.createElement('span');
      seta.className = 'seta';
      seta.setAttribute('aria-hidden', 'true');
      seta.textContent = '→';
      const cons = document.createElement('strong');
      cons.className = 'selo-console';
      cons.textContent = sugestao.console;
      seloCompra.append(rotulo, ' ', plat, ' ', seta, ' ', cons);
    }
    selos.append(seloCompra);

    // Mostra aviso quando Switch/Switch 2 só tem Key Card / edição que exige download
    if (!ehDownload && downloadNintendo.length) {
      const switchParcial = downloadNintendo.filter(p =>
        (p === 'Nintendo Switch 2' || p === 'Nintendo Switch') && (ehFisica ? p !== sugestao.original : true)
      );
      if (switchParcial.length) {
        const aviso = document.createElement('span');
        aviso.className = 'selo selo-aviso';
        const nomes = switchParcial.map(p => p.replace('Nintendo ', '')).join('/');
        aviso.textContent = nomes + ': exige download';
        aviso.title = 'A edição física de ' + switchParcial.join(' e ') + ' não contém o jogo base completo no cartucho (Game-Key Card ou download obrigatório).';
        selos.append(aviso);
      }
    }
  }
  selos.hidden = !selos.children.length;

  const tecnica = item.querySelector('.metadados');
  if (generos.length) tecnica.querySelector('summary').textContent = 'Ficha técnica · ' + generos.slice(0, 2).map(Catalogo.generoPt).join(', ');
  const dl = tecnica.querySelector('dl');
  const descSugestao = sugestao
    ? (sugestao.plataforma === 'PC'
        ? 'PC (digital)'
        : sugestao.plataforma + ' → ' + sugestao.console
          + (sugestao.formato === 'fisica'
              ? ' (mídia física completa)'
          : (sugestao.formato === 'download'
                  ? ' (exige download / cartão de acesso)'
                  : (sugestao.formato === 'incerta' ? ' (formato não confirmado)' : (sugestao.formato === 'desconhecida' ? ' (mídia física não confirmada)' : ' (digital)')))))
    : '';
  const consoleDaEdicao = sugestao?.retrocompativel ? sugestao.original : (sugestao?.console || 'Nintendo');
  const queryFisica = encodeURIComponent(jogo.titulo + ' ' + consoleDaEdicao + ' jogo');
  const linksCompra = item.querySelector('.links-compra');
  if (sugestao) {
    const categoria = sugestao.original === 'Nintendo Switch 2'
      ? 'https://www.nintendo.com/pt-br/store/games/nintendo-switch-2-games/'
      : sugestao.original === 'Nintendo Switch'
        ? 'https://www.nintendo.com/pt-br/store/games/nintendo-switch-games/'
        : 'https://www.nintendo.com/pt-br/store/games/';
    const links = [
      ['Loja Nintendo', categoria],
      ['Amazon · física', 'https://www.amazon.com.br/s?k=' + queryFisica],
      ['Mercado Livre · física', 'https://lista.mercadolivre.com.br/' + queryFisica],
    ];
    if (sugestao.retrocompativel) {
      links.unshift(['Compatibilidade no Switch 2', 'https://www.nintendo.com/pt-br/gaming-systems/switch-2/transfer-guide/compatible-games/']);
    }
    for (const [texto, url] of links) {
      const a = document.createElement('a');
      a.className = 'selo selo-loja';
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = texto;
      linksCompra.append(a);
    }
    linksCompra.hidden = false;
  }
  const campos = [
    ['Primeiro ano no recorte', anoInicial],
    ['Idioma PT-BR', ptbr === 'dublagem' ? 'Dublagem PT-BR' : (ptbr === 'legenda' ? 'Legenda PT-BR' : '')],
    ['Sugestão onde jogar', descSugestao],
    ['Mídia física completa', fisicaNintendo.join(', ')],
    ['Edição física que exige download', downloadNintendo.join(', ')],
    ['Formato físico a confirmar', incertaNintendo.join(', ')],
    ['Compatibilidade Switch 2', sugestao?.retrocompativel ? 'Versão Switch executada por retrocompatibilidade; confirme o título na lista oficial antes de comprar.' : ''],
    ['Gêneros', generos.map(Catalogo.generoPt).join(', ')],
    ['Plataformas', plataformas.join(', ')],
    ['Estúdios e empresas', empresas.join(', ')],
  ];
  for (const [nome, valor] of campos) {
    if (!valor) continue;
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = nome;
    dd.textContent = valor;
    dl.append(dt, dd);
  }
  tecnica.hidden = !dl.children.length;
  mostrarEdicoes(item.querySelector('.edicoes'), jogo.edicoes.length ? jogo.edicoes : [jogo], abrir);
  item.querySelector('.contagem-votos').textContent = inteiro.format(jogo.votos) + ' votos';
  item.querySelector('.percentual').textContent = percentual.format(jogo.conf);
  item.querySelector('.barra i').style.width = (100 * jogo.conf) + '%';
  item.querySelector('.confianca p').textContent = 'Mediana dos ' + jogo.vizinhos + ' vizinhos: ' + inteiro.format(jogo.mediana) + ' votos. Este jogo tem ' + fator.format(jogo.razao) + '× essa mediana.';
  item.querySelector('.nota strong').textContent = decimal.format(jogo.nota);
  return item;
}

function iniciar(dados) {
  const jogos = Rank.preparar(dados.jogos, dados.limite, Rank.apenasNintendo ? Catalogo.temConsoleNintendo : null);
  const catalogo = Catalogo.indexar(jogos);
  el('total-principal').textContent = inteiro.format(jogos.length);
  const comDados = campo => inteiro.format(catalogo.filter(item => item[campo].length > 0).length);
  const comPtbr = inteiro.format(catalogo.filter(item => item.ptbr).length);
  el('cobertura').textContent = 'Há informação de gênero em ' + comDados('generos') + ' jogos, de plataforma em ' + comDados('plataformas') + ', de estúdio ou empresa em ' + comDados('empresas') + ', de PT-BR em ' + comPtbr + ', de jogos na Nintendo em ' + comDados('consolesNintendo') + ' e de mídia física completa Nintendo em ' + comDados('fisicaNintendo') + '.';
  const reforcoNintendo = dados.fonte.reforcoNintendo;
  el('mes').textContent = [dados.fonte.data || dados.fonte.mes, reforcoNintendo?.data ? 'Nintendo: ' + reforcoNintendo.data : ''].filter(Boolean).join(' · ');
  el('origem').href = reforcoNintendo?.url || dados.fonte.url;
  el('origem').textContent = dados.fonte.titulo;
  el('fonte').hidden = false;
  el('escopo').textContent = 'O ranking usa notas e votos do Backloggd Top Rated, reúne ports e remasterizações da mesma obra e mantém remakes como jogos próprios. Para preencher o Top 1.000 Nintendo, a coleta global é complementada pela lista Top Rated filtrada por Nintendo Switch (' + inteiro.format(reforcoNintendo?.posicoesColetadas || 0) + ' posições; ' + inteiro.format(reforcoNintendo?.fichasDetalhadas || 0) + ' fichas detalhadas). As posições de origem ficam nos dados. A lista pública mostra somente jogos com plataforma Nintendo identificada; altere Rank.apenasNintendo em rank.js para reexibir as demais fichas preservadas na base.';
  const maior = jogos.find(j => j.conf === 1);
  if (maior) {
    el('conf75').textContent = 'Cerca de ' + fator.format(Math.sqrt(maior.razao)) + ' vezes a mediana dos vizinhos';
    el('conf100').textContent = fator.format(maior.razao) + ' vezes a mediana, proporção alcançada por ' + maior.titulo;
  }

  const lista = el('lista'), painel = el('painel'), alternar = el('alternar');
  let resultados = [], exibidos = 0, consulta = '', contextoFiltro = {};
  const lote = 50;
  Filtros.montar(catalogo);

  function anexar() {
    const proximo = resultados.slice(exibidos, exibidos + lote);
    lista.append(...proximo.map(item => linha(item, Catalogo.abrirEdicoes(item, consulta), contextoFiltro)));
    exibidos += proximo.length;
    el('mais').hidden = exibidos >= resultados.length;
  }

  function atualizar(gravar = true) {
    const f = Filtros.ler();
    consulta = f.q;
    contextoFiltro = {
      plataformasAtivas: f.plataforma,
      ptbrAtivo: f.ptbr,
      fisicaAtiva: f.fisica,
      acervoAtivo: f.acervo,
    };
    const erro = Filtros.mensagemDeErro(f);
    resultados = erro ? [] : Catalogo.selecionar(catalogo, f);
    exibidos = 0;
    lista.replaceChildren();
    anexar();
    el('cont').textContent = erro || (resultados.length
      ? inteiro.format(resultados.length) + (resultados.length === 1 ? ' jogo' : ' jogos') + (resultados.length === jogos.length ? ' no ranking' : ' de ' + inteiro.format(jogos.length))
      : 'Nenhum jogo corresponde à seleção.');
    el('fim').hidden = !resultados.length;
    Filtros.mostrarAtivos(f);
    if (!painel.hidden) Filtros.mostrarContagens(catalogo, f);
    if (gravar) Filtros.gravar(f);
  }

  el('filtros').addEventListener('input', () => {
    const estavaRolado = el('ranking').getBoundingClientRect().top < 0;
    atualizar();
    if (estavaRolado) el('ranking').scrollIntoView({ block: 'start' });
  });
  alternar.addEventListener('click', () => {
    painel.hidden = !painel.hidden;
    alternar.setAttribute('aria-expanded', String(!painel.hidden));
    if (!painel.hidden) Filtros.mostrarContagens(catalogo, Filtros.ler());
  });
  function fecharPainel() {
    painel.hidden = true;
    alternar.setAttribute('aria-expanded', 'false');
    alternar.focus();
  }
  el('ver-resultados').addEventListener('click', fecharPainel);
  el('filtros').addEventListener('keydown', evento => {
    if (evento.key === 'Escape' && !painel.hidden) fecharPainel();
  });
  el('limpar').addEventListener('click', () => {
    Filtros.limpar();
    atualizar();
    el('busca').focus();
  });
  el('mais').addEventListener('click', () => {
    const anterior = exibidos;
    anexar();
    lista.children[anterior]?.querySelector('.titulo').focus();
  });
  if ('IntersectionObserver' in window) {
    const rolagem = new IntersectionObserver(entradas => {
      if (entradas.some(e => e.isIntersecting) && exibidos < resultados.length) anexar();
    }, { rootMargin: '300px' });
    rolagem.observe(el('mais'));
  }
  el('filtros').hidden = false;
  atualizar(false);
}

fetch('data.json?v=16')
  .then(resposta => {
    if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
    return resposta.json();
  })
  .then(iniciar)
  .catch(() => {
    el('cont').textContent = 'Não foi possível carregar o ranking. Recarregue a página para tentar de novo.';
    el('filtros').hidden = true;
  });
