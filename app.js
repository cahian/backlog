const el = id => document.getElementById(id);
const inteiro = new Intl.NumberFormat('pt-BR');
const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function linha(jogo, i) {
  const item = el('linha').content.cloneNode(true);
  const original = item.querySelector('.original');
  const link = item.querySelector('.titulo');
  const ano = item.querySelector('.ano');
  const edicoes = item.querySelector('.edicoes');
  const confianca = item.querySelector('.confianca');
  item.querySelector('.posicao').textContent = i + 1;
  if (jogo.pos !== i + 1) {
    original.textContent = `era ${jogo.pos}`;
    original.hidden = false;
  }
  link.href = jogo.url;
  link.textContent = jogo.titulo;
  if (jogo.ano) {
    ano.textContent = jogo.ano;
    ano.hidden = false;
  }
  if (jogo.versoes.length) {
    edicoes.querySelector('summary').textContent = jogo.versoes.length === 1
      ? '1 outra edição'
      : `${jogo.versoes.length} outras edições`;
    const lista = edicoes.querySelector('ul');
    for (const titulo of jogo.versoes) {
      const edicao = document.createElement('li');
      edicao.textContent = titulo;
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
  el('mes').textContent = dados.fonte.mes;
  el('origem').href = dados.fonte.url;
  el('fonte').hidden = false;
  el('escopo').textContent = `Seleção de ${inteiro.format(jogos.length)} entradas após agrupar edições, entre ${inteiro.format(dados.totalFonte)} com nota e votos no recorte de ${dados.fonte.titulo}.`;
  el('filtros').hidden = false;

  function renderizar() {
    const exibidos = jogos.slice(0, Number(el('top').value));
    el('cont').textContent = `${inteiro.format(exibidos.length)} de ${inteiro.format(jogos.length)} entradas`;
    el('lista').replaceChildren(...exibidos.map(linha));
    el('fim').hidden = exibidos.length === 0;
  }

  el('top').addEventListener('input', renderizar);
  renderizar();
}

fetch('data.json?v=2')
  .then(resposta => {
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return resposta.json();
  })
  .then(iniciar)
  .catch(() => {
    el('cont').textContent = 'Não foi possível carregar o ranking. Recarregue a página para tentar de novo.';
    el('filtros').hidden = true;
  });
