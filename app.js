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
    const origem = versao.posFonte ? ' · nº ' + versao.posFonte + ' na coleta' : '';
    dados.textContent = [versao.ano, 'nota ' + decimal.format(versao.nota), inteiro.format(versao.votos) + ' votos'].filter(Boolean).join(' · ') + origem;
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
  const { jogo, generos, plataformas, empresas, fisica, fisicaDownload, fisicaIncerta, fisicaSemPtbr, ptbr, anoInicial, anoFinal } = ficha;
  const { plataformasAtivas = [], ptbrAtivo = '', fisicaAtiva = 'completa', acervoAtivo = '' } = contextoFiltro;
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

  const sugestao = Catalogo.sugestaoFisicaBR(fisica, plataformasAtivas, fisicaDownload, fisicaAtiva || 'qualquer', acervoAtivo, fisicaIncerta);
  const selos = item.querySelector('.selos');
  if (ptbr) {
    const seloPt = document.createElement('span');
    seloPt.className = 'selo selo-ptbr' + (ptbr === 'dublagem' ? ' selo-dublado' : '');
    seloPt.textContent = ptbr === 'dublagem' ? 'Dublado PT-BR' : 'Legendado PT-BR';
    selos.append(seloPt);
  }
  if (sugestao && (!fisicaSemPtbr || !ptbrAtivo || sugestao.tipoMidia === 'download')) {
    const ehDownload = sugestao.tipoMidia === 'download';
    const formatoIncerto = sugestao.tipoMidia === 'incerta';
    const seloCompra = document.createElement('span');
    seloCompra.className = 'selo selo-compra' + (ehDownload ? ' selo-download' : '') + (formatoIncerto ? ' selo-aviso' : '');
    const rotulo = document.createElement('span');
    rotulo.className = 'selo-rotulo';
    rotulo.textContent = ehDownload ? 'Edição c/ download:' : (formatoIncerto ? 'Formato não confirmado:' : 'Mídia completa:');
    const plat = document.createElement('strong');
    plat.textContent = sugestao.plataforma;
    const seta = document.createElement('span');
    seta.className = 'seta';
    seta.setAttribute('aria-hidden', 'true');
    seta.textContent = '→';
    const cons = document.createElement('strong');
    cons.className = 'selo-console';
    cons.textContent = sugestao.console;
    const partesTip = [];
    const outrosCompletos = fisica.filter(p => p !== sugestao.original);
    if (outrosCompletos.length) partesTip.push('Jogo completo também em: ' + outrosCompletos.join(', '));
    if (fisicaDownload.length) partesTip.push('Edição que exige download ou código em: ' + fisicaDownload.join(', '));
    if (fisicaIncerta.length) partesTip.push('Formato físico não confirmado em: ' + fisicaIncerta.join(', '));
    if (partesTip.length) seloCompra.title = partesTip.join(' · ');
    seloCompra.append(rotulo, ' ', plat, ' ', seta, ' ', cons);
    selos.append(seloCompra);

    // Mostra quando Switch/Switch 2 só tem edição que exige download.
    if (!ehDownload) {
      const switchParcial = fisicaDownload.filter(p =>
        (p === 'Nintendo Switch 2' || p === 'Nintendo Switch') && p !== sugestao.original
      );
      if (switchParcial.length) {
        const aviso = document.createElement('span');
        aviso.className = 'selo selo-aviso';
        const nomes = switchParcial.map(p => p.replace('Nintendo ', '')).join('/');
        aviso.textContent = nomes + ': exige download';
        aviso.title = 'A edição de ' + switchParcial.join(' e ') + ' não contém o jogo base completo na mídia.';
        selos.append(aviso);
      }
    }
  }
  selos.hidden = !selos.children.length;

  const tecnica = item.querySelector('.metadados');
  if (generos.length) tecnica.querySelector('summary').textContent = 'Ficha técnica · ' + generos.slice(0, 2).map(Catalogo.generoPt).join(', ');
  const dl = tecnica.querySelector('dl');
  const descSugestao = sugestao
    ? sugestao.plataforma + ' → ' + sugestao.console + (sugestao.tipoMidia === 'download' ? ' (exige download ou código)' : (sugestao.tipoMidia === 'incerta' ? ' (formato não confirmado)' : ' (jogo completo na mídia)'))
    : '';
  const campos = [
    ['Primeiro ano no recorte', anoInicial],
    ['Idioma PT-BR', ptbr === 'dublagem' ? 'Dublagem PT-BR' : (ptbr === 'legenda' ? 'Legenda PT-BR' : '')],
    ['Sugestão mídia física (Brasil)', descSugestao],
    ['Jogo completo na mídia', fisica.join(', ')],
    ['Edição que exige download ou código', fisicaDownload.join(', ')],
    ['Formato físico não confirmado', fisicaIncerta.join(', ')],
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
  const jogos = Rank.preparar(dados.jogos, dados.limite);
  const catalogo = Catalogo.indexar(jogos);
  el('total-principal').textContent = inteiro.format(jogos.length);
  const comDados = campo => inteiro.format(catalogo.filter(item => item[campo].length > 0).length);
  const comPtbr = inteiro.format(catalogo.filter(item => item.ptbr).length);
  el('cobertura').textContent = 'Há informação de gênero em ' + comDados('generos') + ' jogos, de plataforma em ' + comDados('plataformas') + ', de estúdio ou empresa em ' + comDados('empresas') + ', de PT-BR em ' + comPtbr + ' e de mídia física completa em ' + comDados('fisica') + '.';
  el('mes').textContent = dados.fonte.data || dados.fonte.mes;
  el('origem').href = dados.fonte.url;
  el('origem').textContent = dados.fonte.titulo;
  el('fonte').hidden = false;
  const adicionais = dados.jogos.filter(j => j.posFonte === null).length;
  el('escopo').textContent = 'Partimos das primeiras ' + inteiro.format(dados.totalFonte) + ' fichas distintas da lista Mais bem avaliados. Acrescentamos ' + adicionais + ' fichas vinculadas. Após reunir as edições, selecionamos os ' + inteiro.format(jogos.length) + ' jogos com maior nota ponderada.';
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

fetch('data.json?v=13')
  .then(resposta => {
    if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
    return resposta.json();
  })
  .then(iniciar)
  .catch(() => {
    el('cont').textContent = 'Não foi possível carregar o ranking. Recarregue a página para tentar de novo.';
    el('filtros').hidden = true;
  });
