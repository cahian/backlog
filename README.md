# Top Backloggd

Ranking independente com notas e votos da comunidade Backloggd. A lista oferece Top 50, Top 100, Top 200 e todos os resultados disponíveis. [Site no GitHub Pages](https://cahian.github.io/backlog/)

## Dados e método

Os dados vêm da versão 3 do recorte de novembro de 2025 publicado por Nycia PF. A seleção contém 400 das 10.301 entradas com nota e distribuição de votos nesse recorte. [Fonte no Kaggle](https://www.kaggle.com/datasets/nyciapf/10-000-backloggd-games-112025)

- O importador soma os votos nas dez faixas de 0,5 a 5 estrelas e usa essas contagens para calcular a média. Ordena pela média bruta e usa a ordem alfabética em empates exatos.
- A confiança relativa divide os votos da entrada pela mediana dos votos de até 10 posições de cada lado na lista sem duplicatas. O percentual pode passar de 100% e serve para informar o volume relativo de avaliações.
- O arquivo [scripts/edicoes.json](scripts/edicoes.json) define grupos revisados por URL. A lista mantém só a edição mais bem colocada de cada grupo, com seus votos próprios.

A publicação usa um recorte fixo. Para regenerar, extraia o CSV da fonte e execute:

```sh
python3 scripts/importar.py /caminho/Backloggd_Nov2025.csv
node --test rank.test.js
```

O SHA-256 do CSV utilizado é `4a4a899da18d2d7c819b63073054138e87854d25bb408235d342b3f9f6a9353b`.
