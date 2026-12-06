(function (root) {
  const JANELA = 10;

  function mediana(votos) {
    const ordem = [...votos].sort((a, b) => a - b);
    const meio = Math.floor(ordem.length / 2);
    return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
  }

  function preparar(lista) {
    const jogos = agrupar([...lista].sort((a, b) => a.pos - b.pos));
    return jogos.map((jogo, i) => {
      const antes = jogos.slice(Math.max(0, i - JANELA), i);
      const depois = jogos.slice(i + 1, i + JANELA + 1);
      const vizinhos = [...antes, ...depois].map(j => j.votos);
      const referencia = vizinhos.length ? mediana(vizinhos) : jogo.votos;
      const total = jogo.votos + referencia;
      return {
        ...jogo,
        mediana: referencia,
        conf: total ? jogo.votos / total : 0.5,
      };
    });
  }

  function agrupar(jogos) {
    const grupos = new Map();
    const resultado = [];
    for (const jogo of jogos) {
      const grupo = jogo.grupo;
      const anterior = grupo && grupos.get(grupo);
      if (anterior) {
        const { titulo, ano, url } = jogo;
        anterior.versoes.push({ titulo, ano, url });
      } else {
        const linha = { ...jogo, versoes: [] };
        if (grupo) grupos.set(grupo, linha);
        resultado.push(linha);
      }
    }
    return resultado;
  }

  const api = { preparar };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Rank = api;
})(this);
