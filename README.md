# Top Backloggd

Ranking independente com notas, votos e capas da comunidade. [Abrir o ranking](https://cahian.github.io/backlog/)

## Dados e classificação

A coleta de 6 de dezembro de 2026 identificou 1.795 fichas distintas nas primeiras 30 páginas da lista pública Mais bem avaliados e consultou 109 fichas complementares de edições relacionadas. Reunimos as edições e ordenamos as médias ponderadas antes de selecionar os 1.000 jogos. A cobertura se limita às fichas identificadas no recorte. [Ranking da fonte](https://backloggd.com/games/lib/rating/)

- Cada ficha independente contribui uma vez com a sua média e seu número de avaliações. O jogo unificado recebe a soma dos votos e a média ponderada, calculada antes do arredondamento. Uma edição cujos votos a fonte já inclui na ficha principal aparece identificada nos detalhes e pode ser encontrada pela busca. Uma pessoa pode avaliar mais de uma ficha independente.
- Ports, remasters e edições expandidas entram com o original. Remakes substanciais e capítulos com conteúdo distinto têm fichas próprias. DLCs avulsos, mods, ferramentas, atualizações avulsas e coletâneas de jogos distintos ficam fora. [Equivalências revisadas](scripts/edicoes.json)
- A classificação usa a nota ponderada e a ordem alfabética em empates exatos. A confiança mede o volume de votos relativo à mediana de até dez vizinhos de cada lado no Top 1.000. Cresce linearmente de 0% a 50% até a mediana e logaritmicamente até 100% na maior proporção observada. A busca e o tamanho da lista preservam as posições e os índices globais.
- Gêneros, plataformas e estúdios ou empresas vêm das fichas das edições. O filtro de ano e a ordenação por lançamento usam o primeiro ano conhecido entre as edições incluídas. As capas são exibidas a partir do [IGDB](https://www.igdb.com/).

## Explorar o Top 1.000

A busca aceita títulos, edições, anos, gêneros, empresas, idioma em português e nomes ou siglas de plataformas. Os filtros permitem combinar gênero, plataforma, empresa, intervalo de anos, nota, votos, confiança, idioma PT-BR (legenda ou dublagem), onde jogar (Nintendo ou PC, apenas Nintendo, apenas PC ou qualquer plataforma), mídia física na Nintendo (distinguindo jogo completo no cartucho/disco, Game-Key Cards, códigos na caixa e formatos não confirmados), tipo de ficha e posição geral. Por padrão, a página abre filtrando confiança mínima de 5%, ao menos legenda em PT-BR e jogos disponíveis na Nintendo ou no PC (sem remover os demais da base). A recomendação prioriza sempre a Nintendo — sugerindo mídia física apenas quando há edição completa na Nintendo — e cai para PC (digital) quando o jogo não está em nenhum console da Nintendo. Dentro de uma mesma lista de gêneros ou plataformas, qualquer opção marcada é suficiente. A lista de plataformas aparece ordenada do maior catálogo para o menor, e a contagem ao lado de cada opção considera os outros filtros ativos.

## Classificação da mídia

No Switch 2, Game-Key Card exige baixar o jogo completo e não conta como jogo completo no cartão, conforme a [Nintendo](https://en-americas-support.nintendo.com/app/answers/detail/a_id/68415/~/nintendo-switch-2-game-key-card-overview). Conferimos os formatos dos jogos nas listas de [Game-Key Cards confirmados](https://www.nintendolife.com/guides/every-nintendo-switch-2-game-key-card-release) e de [cartuchos com o jogo completo](https://www.nintendolife.com/guides/every-nintendo-switch-2-physical-release-with-the-full-game-on-the-cart). Códigos na caixa, discos ou cartões que não permitem jogar o jogo base sem baixar conteúdo essencial entram no filtro “Edição que exige download ou código”. Patches opcionais e códigos de DLC não removem um jogo da categoria completa quando o jogo base está na mídia. Edições físicas anunciadas sem informação confiável sobre o conteúdo ficam na categoria de formato não confirmado. “Sem edição física confirmada” indica que as fontes consultadas não identificaram uma edição física para aquele jogo. Para discos de PlayStation e Xbox, usamos testes por plataforma e edição do [Does It Play?](https://www.doesitplay.org/methodology).

A ordenação pode seguir a nota, o volume de votos, a confiança, o ano ou o título. A posição ao lado da capa mostra a classificação geral por nota em todas as visualizações. O endereço preserva a seleção. [Exemplo com aventuras de PlayStation 2 ordenadas por votos](https://cahian.github.io/backlog/?genero=Adventure&plataforma=PlayStation+2&ordem=votos)

## Reproduzir o ranking

O arquivo de origem contém as fichas da lista, fichas complementares e as edições que a fonte contabiliza junto ao jogo principal. O importador também aceita o CSV histórico. [Recorte utilizado](dados/recorte.json)

```sh
python3 scripts/importar.py dados/recorte.json
node --test
python3 -B -m unittest discover -s scripts
```
