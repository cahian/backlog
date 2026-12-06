const el = id => document.getElementById(id);
const inteiro = new Intl.NumberFormat('pt-BR');
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function linha(jogo, i) {
  const item = el('linha').content.cloneNode(true);
  const original = item.querySelector('.original');
  const link = item.querySelector('.titulo');
  const ano = item.querySelector('.ano');
  const edicoes = item.querySelector('.edicoes');
  const medidor = item.querySelector('meter');
  const confianca = item.querySelector('.confianca');
  const percentual = Math.floor(jogo.conf * 100);
  const classe = Rank.classe(jogo.conf);
  const grau = classe === 'media' ? 'média' : classe;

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
  confianca.classList.add(classe);
  confianca.title = `Confiabilidade ${grau} · mediana dos vizinhos: ${inteiro.format(jogo.mediana)} votos`;
  medidor.value = percentual;
  medidor.setAttribute('aria-valuetext', `${percentual}%, ${grau}`);
  item.querySelector('.percentual').textContent = `${percentual}% · ${grau}`;
  item.querySelector('.nota strong').textContent = decimal.format(jogo.nota);
  return item;
}

function iniciar(dados) {
  const jogos = Rank.preparar(dados.jogos);
  el('mes').textContent = dados.fonte.mes;
  el('origem').href = dados.fonte.url;
  el('fonte').hidden = false;
  el('escopo').textContent = `Seleção de ${inteiro.format(jogos.length)} entradas entre ${inteiro.format(dados.totalFonte)} com nota e votos no recorte de ${dados.fonte.titulo}.`;
  el('filtros').hidden = false;

  function renderizar() {
    const corte = Number(el('min').value);
    el('minv').value = `${corte}%`;
    el('min').setAttribute('aria-valuetext', `${corte}%`);
    const visiveis = Rank.filtrar(jogos, { min: corte / 100, semDuplicados: el('dup').checked });
    const exibidos = visiveis.slice(0, Number(el('top').value));
    const total = inteiro.format(exibidos.length);
    const ocultos = inteiro.format(jogos.length - visiveis.length);
    el('cont').textContent = exibidos.length
      ? `${total} exibidos de ${inteiro.format(visiveis.length)} · ${ocultos} ocultos pelos filtros`
      : 'Nenhum jogo passa pelo filtro. Reduza a confiabilidade mínima para ver mais resultados.';
    el('lista').replaceChildren(...exibidos.map(linha));
    el('fim').hidden = exibidos.length === 0;
  }

  for (const id of ['min', 'dup', 'top']) {
    el(id).addEventListener('input', renderizar);
  }
  renderizar();
}

fetch('data.json')
  .then(resposta => {
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return resposta.json();
  })
  .then(iniciar)
  .catch(() => {
    el('cont').textContent = 'Não foi possível carregar o ranking. Recarregue a página para tentar de novo.';
    el('filtros').hidden = true;
  });
