# Top Backloggd

Ranking independente com notas, votos e capas da comunidade. [Abrir o ranking](https://cahian.github.io/backlog/)

## Dados e classificação

O recorte de 6 de dezembro de 2026 parte das primeiras 360 fichas da lista pública Mais bem avaliados. Inclui fichas complementares de jogos candidatos quando a fonte informa uma relação de edição ou a equivalência foi revisada. A cobertura se limita às edições identificadas neste recorte. [Ranking da fonte](https://backloggd.com/games/lib/rating/)

- Cada ficha independente contribui uma vez com a sua média e seu número de avaliações. O jogo unificado recebe a soma dos votos e a média ponderada, calculada antes do arredondamento. Uma edição cujos votos a fonte já inclui na ficha principal aparece identificada nos detalhes e pode ser encontrada pela busca. Uma pessoa pode avaliar mais de uma ficha independente.
- Ports, remasters e edições expandidas entram com o original. Remakes substanciais e capítulos com conteúdo distinto têm fichas próprias. DLCs avulsos, mods, atualizações avulsas e coletâneas de jogos distintos ficam fora. [Equivalências revisadas](scripts/edicoes.json)
- A classificação usa a nota ponderada e a ordem alfabética em empates exatos. A confiança mede o volume de votos relativo à mediana de até dez vizinhos de cada lado. Cresce linearmente de 0% a 50% até a mediana e logaritmicamente até 100% na maior proporção observada. A busca e o tamanho da lista preservam as posições e os índices globais.
- A busca percorre todos os jogos, títulos de edições e anos. O endereço preserva a consulta. As capas são exibidas a partir do [IGDB](https://www.igdb.com/).

## Reproduzir o ranking

O arquivo de origem contém as fichas da lista, fichas complementares e as edições que a fonte contabiliza junto ao jogo principal. O importador também aceita o CSV histórico. [Recorte utilizado](dados/recorte.json)

```sh
python3 scripts/importar.py dados/recorte.json
node --test rank.test.js
```
