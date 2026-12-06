# Top Backloggd

Ranking independente com notas, votos e capas da comunidade Backloggd. [Site no GitHub Pages](https://cahian.github.io/backlog/)

## Dados e método

O recorte de 6 de dezembro de 2026 começa nas primeiras 360 entradas da lista pública Mais bem avaliados. O importador usa a média bruta e a contagem de avaliações publicadas na página de cada jogo. A lista tem data fixa. [Origem dos dados](https://backloggd.com/games/lib/rating/)

- A ordem segue a média bruta, com ordem alfabética para empates exatos. Para calcular a confiança relativa, divida os votos do jogo pela soma dos votos com a mediana de até dez posições acima e abaixo após o agrupamento. A mediana equivale a 50% nessa escala.
- Ports, remasters e edições expandidas são agrupados pelas relações publicadas no Backloggd ou por [equivalências revisadas](scripts/edicoes.json). A versão de maior média representa o grupo, com seus próprios votos. DLCs, mods e coletâneas de jogos distintos ficam fora da lista. Remakes substanciais recebem entrada própria.
- As ilustrações vêm das capas exibidas pelo Backloggd. [IGDB](https://www.igdb.com/)

O importador aceita um recorte JSON com `data`, `total` e `dados`. Cada entrada em `dados` contém `url`, `titulo`, `ano`, `nota`, `votos`, `capa` e `relations`, uma lista de relações com `tipo` e `urls`.

```sh
python3 scripts/importar.py /caminho/recorte.json
node --test rank.test.js
```
