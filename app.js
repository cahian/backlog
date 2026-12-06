const el = id => document.getElementById(id);
const inteiro = new Intl.NumberFormat('pt-BR');
const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const fator = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function normalizar(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').replace(/['’]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function nomes(versao) {
  return [normalizar(versao.titulo + ' ' + versao.ano), ...(versao.incluidas || []).map(e => normalizar(e.titulo))];
}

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
    const origem = versao.posFonte ? ' · nº ' + versao.posFonte + ' na fonte' : '';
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

function linha(jogo, abrir) {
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
  item.querySelector('.ano').textContent = [jogo.ano, jogo.remake ? 'Remake' : ''].filter(Boolean).join(' · ');
  mostrarEdicoes(item.querySelector('.edicoes'), jogo.edicoes.length ? jogo.edicoes : [jogo], abrir);
  item.querySelector('.contagem-votos').textContent = inteiro.format(jogo.votos) + ' votos';
  item.querySelector('.percentual').textContent = percentual.format(jogo.conf);
  item.querySelector('.barra i').style.width = (100 * jogo.conf) + '%';
  item.querySelector('.confianca p').textContent = 'Mediana dos ' + jogo.vizinhos + ' vizinhos: ' + inteiro.format(jogo.mediana) + ' votos. Este jogo tem ' + fator.format(jogo.razao) + '× essa mediana.';
  item.querySelector('.nota strong').textContent = decimal.format(jogo.nota);
  return item;
}

function iniciar(dados) {
  const jogos = Rank.preparar(dados.jogos);
  const catalogo = jogos.map(jogo => ({
    jogo, principal: normalizar(jogo.titulo + ' ' + jogo.ano),
    nomes: (jogo.edicoes.length ? jogo.edicoes : [jogo]).flatMap(nomes),
  }));
  el('mes').textContent = dados.fonte.data || dados.fonte.mes;
  el('origem').href = dados.fonte.url;
  el('origem').textContent = dados.fonte.titulo;
  el('fonte').hidden = false;
  const adicionais = dados.jogos.filter(j => j.posFonte === null).length;
  el('escopo').textContent = 'Partimos das primeiras ' + inteiro.format(dados.totalFonte) + ' fichas da fonte. Acrescentamos ' + adicionais + ' fichas de edições vinculadas aos jogos selecionados. O recorte reúne ' + jogos.length + ' jogos.';
  const maior = jogos.find(j => j.conf === 1);
  if (maior) {
    el('conf75').textContent = 'Cerca de ' + fator.format(Math.sqrt(maior.razao)) + ' vezes a mediana dos vizinhos';
    el('conf100').textContent = fator.format(maior.razao) + ' vezes a mediana, proporção alcançada por ' + maior.titulo;
  }

  const busca = el('busca'), top = el('top'), lista = el('lista');
  const parametros = new URLSearchParams(location.search);
  const tamanhos = [...top.options].map(o => o.value);
  let tamanho = tamanhos.includes(parametros.get('top')) ? parametros.get('top') : 'tudo';
  busca.value = (parametros.get('q') || '').slice(0, busca.maxLength);

  function atualizar(endereco = true) {
    const texto = busca.value.trim();
    const termos = normalizar(texto).split(' ').filter(Boolean);
    const procurando = texto.length > 0;
    const contem = nome => termos.length > 0 && termos.every(t => nome.includes(t));
    const resultados = procurando ? catalogo.filter(c => c.nomes.some(contem)) : catalogo;
    const limite = procurando || tamanho === 'tudo' ? jogos.length : Number(tamanho);
    const exibidos = resultados.slice(0, limite);
    const numero = exibidos.length;
    top.value = procurando ? 'tudo' : tamanho;
    top.disabled = procurando;
    el('cont').textContent = procurando
      ? (numero ? numero + (numero === 1 ? ' resultado' : ' resultados') + ' em ' + jogos.length + ' jogos' : 'Nenhum jogo ou edição encontrado para “' + texto + '”.')
      : 'Exibindo ' + numero + ' de ' + jogos.length + ' jogos';
    lista.replaceChildren(...exibidos.map(c => linha(c.jogo, procurando && !contem(c.principal))));
    el('limpar').hidden = !procurando;
    el('fim').hidden = !numero;
    el('mais').hidden = procurando || numero >= jogos.length;
    if (!el('mais').hidden) el('mais').textContent = 'Ver mais jogos';
    if (endereco) {
      const url = new URL(location.href);
      if (texto) url.searchParams.set('q', texto); else url.searchParams.delete('q');
      if (tamanho === 'tudo') url.searchParams.delete('top'); else url.searchParams.set('top', tamanho);
      history.replaceState(null, '', url);
    }
  }

  function mudarVista() {
    const barraFixa = el('ranking').getBoundingClientRect().top < 0;
    atualizar();
    if (barraFixa) el('ranking').scrollIntoView({ block: 'start' });
  }
  busca.addEventListener('input', mudarVista);
  top.addEventListener('change', () => { tamanho = top.value; mudarVista(); });
  el('limpar').addEventListener('click', () => { busca.value = ''; atualizar(); busca.focus(); });
  el('mais').addEventListener('click', () => {
    const anterior = lista.children.length;
    tamanho = tamanhos[tamanhos.indexOf(tamanho) + 1] || 'tudo';
    atualizar();
    lista.children[anterior]?.querySelector('.titulo').focus();
  });
  el('filtros').hidden = false;
  atualizar(false);
}

fetch('data.json?v=8')
  .then(resposta => {
    if (!resposta.ok) throw new Error('HTTP ' + resposta.status);
    return resposta.json();
  })
  .then(iniciar)
  .catch(() => {
    el('cont').textContent = 'Não foi possível carregar o ranking. Recarregue a página para tentar de novo.';
    el('filtros').hidden = true;
  });
