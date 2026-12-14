# Top Backloggd · Nintendo

[Abrir o ranking](https://cahian.github.io/backlog/) · [Minha Gamelist e Wishlist](https://cahian.github.io/gamelist/)

O site mostra os **1.000 jogos Nintendo mais bem avaliados** no Backloggd. Mantém a métrica Top Rated: reúne as fichas da mesma obra, calcula a média ponderada pelas avaliações e ordena pela nota sem arredondar. Depois de filtrar os grupos com alguma plataforma Nintendo identificada, a página exibe os mil primeiros. Remakes substanciais seguem como jogos próprios; ports e remasterizações entram com o original.

## Origem e recorte

A base global preserva as 1.795 fichas distintas coletadas nas primeiras 30 páginas de [Backloggd Top Rated](https://backloggd.com/games/lib/rating/) em 6 de dezembro de 2026 e 109 fichas complementares de edições relacionadas. Para ampliar a cobertura Nintendo, acrescentamos 1.200 posições da lista Top Rated filtrada por Nintendo Switch, consultada em 14 de dezembro de 2026. A união produz 2.256 fichas de origem e 1.190 grupos com plataforma Nintendo; a nota ponderada dessa união escolhe o Top 1.000 mostrado.

Cada ficha independente contribui uma vez com sua nota e número de avaliações. O grupo recebe a soma dos votos e a média ponderada, calculada antes do arredondamento. Quando a fonte já inclui uma edição na ficha principal, ela aparece identificada nos detalhes e não é somada de novo. Uma pessoa pode ter avaliado mais de uma ficha.

Ports, remasters e edições expandidas entram com o original. Remakes substanciais e capítulos com conteúdo distinto têm fichas próprias. DLCs avulsos, mods, ferramentas, atualizações avulsas e coletâneas de jogos distintos ficam fora. [Equivalências revisadas](scripts/edicoes.json).

O ranking usa a nota ponderada e a ordem alfabética em empates exatos. A confiança compara votos com a mediana de até dez vizinhos de cada lado no Top 1.000. As posições de origem são mantidas nos dados; busca, filtros e ordenação não mudam a classificação geral.

## Console, mídia e compras

A recomendação prioriza a edição Nintendo mais atual identificada. Jogos de Switch 1 recebem recomendação para Switch 2 por retrocompatibilidade, com aviso para conferir cada título na [lista oficial de compatibilidade da Nintendo](https://www.nintendo.com/pt-br/gaming-systems/switch-2/transfer-guide/compatible-games/). A lista contém exceções e jogos parcialmente compatíveis.

O status físico distingue **cartucho/disco completo**, **mídia física que exige download**, **formato físico a confirmar** e **mídia física não confirmada**. Game-Key Cards não contêm o jogo completo e exigem download, segundo a [Nintendo](https://pt-americas-support.nintendo.com/app/answers/detail/a_id/69920/p/1095). Status desconhecido não é apresentado como digital. Os links abrem a categoria da [loja Nintendo](https://www.nintendo.com/pt-br/store/games/), buscas na Amazon e no Mercado Livre; preço e estoque dependem das lojas.

A lista pública esconde grupos sem console Nintendo identificado. Os registros continuam em `data.json`; para incluí-los novamente, altere `apenasNintendo` para `false` em [rank.js](rank.js). A [Gamelist](https://cahian.github.io/gamelist/) usa o catálogo compartilhado para ligar jogos, consoles e status de mídia.

## Gerar os dados

O recorte global está em [dados/recorte.json](dados/recorte.json); o reforço Nintendo está em [dados/recorte-nintendo-switch.json](dados/recorte-nintendo-switch.json). Gere os dados do site e o catálogo compartilhado assim:

```sh
python3 scripts/importar.py dados/recorte.json --nintendo dados/recorte-nintendo-switch.json
python3 scripts/exportar_nintendo.py
```

`data.json` mantém todas as fichas de origem, inclusive as que a interface oculta. `nintendo-catalog.js` contém os grupos Nintendo e os metadados compartilhados com a Gamelist. O importador aceita também o CSV histórico.
