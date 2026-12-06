#!/usr/bin/env python3
"""Gera data.json usando o recorte Backloggd_Nov2025.csv do Kaggle."""

import argparse
import csv
import json
from pathlib import Path
import re

PROJETO = Path(__file__).resolve().parents[1]
FONTE = "https://www.kaggle.com/datasets/nyciapf/10-000-backloggd-games-112025"
NOTAS = [f"{nota / 2:.1f} ratings" for nota in range(1, 11)]
URL_JOGO = re.compile(r"https://backloggd\.com/games/([a-z0-9.$-]+)/")


def ler_jogos(arquivo):
    with arquivo.open(encoding="utf-8-sig", newline="") as entrada:
        linhas = csv.DictReader(entrada)
        exigidas = {"Title", "URL", "Average rating", "Year", *NOTAS}
        faltam = exigidas - set(linhas.fieldnames or [])
        if faltam:
            raise ValueError(f"Colunas ausentes: {', '.join(sorted(faltam))}")

        jogos = []
        slugs = set()
        for linha in linhas:
            distribuicao = [int(linha[coluna]) for coluna in NOTAS]
            votos = sum(distribuicao)
            if not votos or not linha["Average rating"]:
                continue
            nota = sum(i * quantidade for i, quantidade in enumerate(distribuicao, 1)) / (2 * votos)
            url = linha["URL"]
            titulo = linha["Title"].strip()
            slug = URL_JOGO.fullmatch(url)
            if not titulo or not slug or not 0.5 <= nota <= 5 or min(distribuicao) < 0:
                raise ValueError(f"Registro inválido na linha {linhas.line_num}: {titulo}")
            if slug[1] in slugs:
                raise ValueError(f"URL duplicada na fonte: {url}")
            slugs.add(slug[1])
            ano = linha["Year"].strip()
            jogos.append({
                "titulo": titulo,
                "nota": nota,
                "votos": votos,
                "ano": ano if re.fullmatch(r"\d{4}", ano) else "",
                "url": url,
            })
        return jogos


def importar(arquivo, top):
    grupos = json.loads((PROJETO / "scripts" / "edicoes.json").read_text(encoding="utf-8"))
    por_slug = {}
    for grupo, slugs in grupos.items():
        for slug in slugs:
            if slug in por_slug:
                raise ValueError(f"Edição em mais de um grupo: {slug}")
            por_slug[slug] = grupo

    jogos = ler_jogos(arquivo)
    jogos.sort(key=lambda j: (-j["nota"], j["titulo"].casefold(), j["url"]))
    recorte = jogos[:top]
    for posicao, jogo in enumerate(recorte, 1):
        jogo["pos"] = posicao
        jogo["nota"] = round(jogo["nota"], 4)
        slug = URL_JOGO.fullmatch(jogo["url"])[1]
        if slug in por_slug:
            jogo["grupo"] = por_slug[slug]
    return {
        "fonte": {"titulo": "Nycia PF · Kaggle", "url": FONTE, "mes": "novembro de 2025"},
        "totalFonte": len(jogos),
        "jogos": recorte,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--top", type=int, default=400)
    parser.add_argument("--saida", type=Path, default=PROJETO / "data.json")
    args = parser.parse_args()
    if args.top <= 0:
        parser.error("--top deve ser maior que zero")
    try:
        dados = importar(args.csv, args.top)
    except (OSError, ValueError) as erro:
        parser.exit(1, f"{erro}\n")
    args.saida.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f'{len(dados["jogos"])} jogos de {dados["totalFonte"]} entradas com nota e votos.')


if __name__ == "__main__":
    main()
