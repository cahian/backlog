const el = id => document.getElementById(id);
const inteiro = new Intl.NumberFormat('pt-BR');
const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const fator = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function linha(jogo, i) {
  const item = el('linha').content.cloneNode(true);
  const original = item.querySelector('.original');
  const link = item.querySelector('.titulo');
  const ano = item.querySelector('.ano');
  const capa = item.querySelector('.capa');
  const edicoes = item.querySelector('.edicoes');
  const confianca = item.querySelector('.confianca');
  item.querySelector('.posicao').textContent = i + 1;
  if (jogo.pos !== i + 1) {
    original.textContent = `era ${jogo.pos}`;
    original.hidden = false;
  }
  link.href = jogo.url;
  link.textContent = jogo.titulo;
  if (jogo.capa) {
    capa.src = jogo.capa;
    capa.hidden = false;
  }
  if (jogo.ano) {
    ano.textContent = jogo.ano;
    ano.hidden = false;
  }
  if (jogo.versoes.length) {
    edicoes.querySelector('summary').textContent = jogo.versoes.length === 1
      ? '1 outra edição'
      : `${jogo.versoes.length} outras edições`;
    const lista = edicoes.querySelector('ul');
    for (const versao of jogo.versoes) {
      const edicao = document.createElement('li');
      const linkEdicao = document.createElement('a');
      linkEdicao.href = versao.url;
      linkEdicao.textContent = versao.ano ? `${versao.titulo} (${versao.ano})` : versao.titulo;
      edicao.append(linkEdicao);
      lista.append(edicao);
    }
    edicoes.hidden = false;
  }

  item.querySelector('.contagem-votos').textContent = `${inteiro.format(jogo.votos)} votos`;
  confianca.title = `Mediana dos vizinhos: ${inteiro.format(jogo.mediana)} votos`;
  item.querySelector('.percentual').textContent = percentual.format(jogo.conf);
  item.querySelector('.nota strong').textContent = decimal.format(jogo.nota);
  return item;
}

function iniciar(dados) {
  const jogos = Rank.preparar(dados.jogos);
  el('mes').textContent = dados.fonte.data || dados.fonte.mes;
  el('origem').href = dados.fonte.url;
  el('origem').textContent = dados.fonte.titulo;
  el('fonte').hidden = false;
  el('escopo').textContent = `O recorte parte de ${inteiro.format(dados.totalFonte)} entradas da lista Mais bem avaliados do Backloggd. A média bruta ordena os jogos, e o agrupamento deixa ${inteiro.format(jogos.length)} entradas.`;
  const maior = jogos.find(jogo => jogo.conf === 1);
  if (maior) {
    el('conf75').textContent = `Cerca de ${fator.format(Math.sqrt(maior.razao))} vezes os votos da mediana`;
    el('conf100').textContent = `${fator.format(maior.razao)} vezes a mediana, o maior valor do recorte, de ${maior.titulo}`;
  }
  el('filtros').hidden = false;

  function renderizar() {
    const limite = el('top').value;
    const exibidos = limite === 'tudo' ? jogos : jogos.slice(0, Number(limite));
    el('cont').textContent = `${inteiro.format(exibidos.length)} de ${inteiro.format(jogos.length)} entradas`;
    el('lista').replaceChildren(...exibidos.map(linha));
    el('fim').hidden = exibidos.length === 0;
  }

  el('top').addEventListener('input', renderizar);
  renderizar();
}

fetch('data.json?v=3')
  .then(resposta => {
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return resposta.json();
  })
  .then(iniciar)
  .catch(() => {
    el('cont').textContent = 'Não foi possível carregar o ranking. Recarregue a página para tentar de novo.';
    el('filtros').hidden = true;
  });
