(function (root) {
  const JANELA = 10;
  const alfabeto = new Intl.Collator('pt-BR');
  // Altere para false para reexibir também as fichas fora do catálogo Nintendo.
  const apenasNintendo = true;

  function mediana(votos) {
    const ordem = [...votos].sort((a, b) => a - b);
    const meio = Math.floor(ordem.length / 2);
    return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
  }

  function preparar(lista, limite, elegivel = null) {
    const ordenados = agrupar(lista).filter(jogo => !elegivel || elegivel(jogo))
      .sort((a, b) => b.nota - a.nota || alfabeto.compare(a.titulo, b.titulo) || a.pos - b.pos)
      .slice(0, limite);
    const jogos = ordenados.map((jogo, i) => {
      const antes = ordenados.slice(Math.max(0, i - JANELA), i);
      const depois = ordenados.slice(i + 1, i + JANELA + 1);
      const vizinhos = [...antes, ...depois].map(j => j.votos);
      const referencia = vizinhos.length ? mediana(vizinhos) : jogo.votos;
      const razao = referencia ? jogo.votos / referencia : 0;
      return { ...jogo, colocacao: i + 1, vizinhos: vizinhos.length, mediana: referencia, razao };
    });

    const logMaximo = Math.log(Math.max(1, ...jogos.map(j => j.razao)));
    return jogos.map(jogo => ({
      ...jogo,
      conf: jogo.razao <= 1 ? jogo.razao / 2 : (1 + Math.log(jogo.razao) / logMaximo) / 2,
    }));
  }

  function agrupar(jogos) {
    const grupos = new Map();
    for (const jogo of jogos) {
      const chave = jogo.grupo || jogo;
      const edicoes = grupos.get(chave) || [];
      edicoes.push(jogo);
      grupos.set(chave, edicoes);
    }

    return Array.from(grupos.values(), edicoes => {
      if (edicoes.length === 1) return { ...edicoes[0], edicoes: [] };

      edicoes.sort((a, b) => b.votos - a.votos || a.pos - b.pos);
      const principal = edicoes[0];
      const votos = edicoes.reduce((total, edicao) => total + edicao.votos, 0);
      const pontos = edicoes.reduce((total, edicao) => total + edicao.nota * edicao.votos, 0);
      return { ...principal, votos, nota: votos ? pontos / votos : principal.nota, edicoes };
    });
  }

  const api = { preparar, apenasNintendo };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Rank = api;
})(this);
