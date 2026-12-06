(function (root) {
  const JANELA = 10;

  function mediana(votos) {
    const ordem = [...votos].sort((a, b) => a - b);
    const meio = Math.floor(ordem.length / 2);
    return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
  }

  function preparar(lista) {
    const jogos = [...lista].sort((a, b) => a.pos - b.pos);
    return jogos.map((jogo, i) => {
      const antes = jogos.slice(Math.max(0, i - JANELA), i);
      const depois = jogos.slice(i + 1, i + JANELA + 1);
      const vizinhos = [...antes, ...depois].map(j => j.votos);
      const referencia = vizinhos.length ? mediana(vizinhos) : jogo.votos;
      return {
        ...jogo,
        mediana: referencia,
        conf: referencia ? Math.min(1, jogo.votos / referencia) : 1,
      };
    });
  }

  function filtrar(jogos, { min = 0, semDuplicados = true } = {}) {
    const grupos = new Map();
    const resultado = [];
    for (const jogo of jogos) {
      if (jogo.conf < min) continue;
      const grupo = semDuplicados && jogo.grupo;
      const anterior = grupo && grupos.get(grupo);
      if (anterior) {
        anterior.versoes.push(jogo.titulo);
      } else {
        const linha = { ...jogo, versoes: [] };
        if (grupo) grupos.set(grupo, linha);
        resultado.push(linha);
      }
    }
    return resultado;
  }

  const classe = c => c >= 0.6 ? 'alta' : c >= 0.25 ? 'media' : 'baixa';
  const api = { JANELA, preparar, filtrar, classe };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Rank = api;
})(this);
