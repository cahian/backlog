#!/usr/bin/env python3
"""Gera data.json a partir de um recorte do Backloggd em JSON ou do CSV histórico."""

import argparse
import csv
import json
from pathlib import Path
import re
from urllib.parse import urljoin

PROJETO = Path(__file__).resolve().parents[1]
FONTE = "https://www.kaggle.com/datasets/nyciapf/10-000-backloggd-games-112025"
NOTAS = [f"{nota / 2:.1f} ratings" for nota in range(1, 11)]
ORIGEM = "https://backloggd.com"
URL_JOGO = re.compile(r"https://backloggd\.com/games/([a-z0-9.$-]+)/")
CAPA_IGDB = re.compile(r"https://images\.igdb\.com/igdb/image/upload/t_[a-z0-9_]+/[a-z0-9]+\.jpg")
EDICAO = re.compile(r"\b(port|remaster|expanded game|re-release|version)\b", re.I)
EXTRA = re.compile(r"\b(expansion|dlc|mod|fork|add-on|addon)\b", re.I)
COLETANEAS = {
    "ace-attorney-investigations-collection",
    "batman-arkham-collection",
    "bioshock-the-collection",
    "castlevania-dominus-collection",
    "dark-souls-trilogy",
    "hitman-trilogy--1",
    "kingdom-hearts-hd-1-dot-5-plus-2-dot-5-remix",
    "kingdom-hearts-hd-2-dot-5-remix",
    "kingdom-hearts-the-story-so-far",
    "marvel-vs-capcom-fighting-collection-arcade-classics",
    "mass-effect-legendary-edition",
    "mass-effect-trilogy",
    "metal-gear-solid-hd-collection",
    "metal-gear-solid-hd-edition-2-and-3",
    "metal-gear-solid-the-legacy-collection",
    "metroid-prime-trilogy",
    "phoenix-wright-ace-attorney-trilogy",
    "phoenix-wright-ace-attorney-trilogy-hd",
    "portal-companion-collection",
    "super-mario-all-stars-plus-super-mario-world",
    "the-ico-and-shadow-of-the-colossus-collection",
    "the-legend-of-zelda-collectors-edition",
    "the-orange-box",
    "the-walking-dead-the-telltale-definitive-series",
    "uncharted-legacy-of-thieves-collection",
}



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


def slug_do_jogo(url):
    match = URL_JOGO.fullmatch(urljoin(ORIGEM, url))
    if not match:
        raise ValueError(f"Endereço de jogo inválido: {url}")
    return match[1]


def agrupar_edicoes(grupos, registros):
    representantes = {}

    def raiz(slug):
        while slug in representantes:
            slug = representantes[slug]
        return slug

    def unir(edicao, base):
        origem, destino = raiz(edicao), raiz(base)
        if origem != destino:
            representantes[origem] = destino

    for grupo, slugs in grupos.items():
        for slug in slugs:
            unir(slug, grupo)
    for jogo in registros:
        for relacao in jogo["relations"]:
            if EDICAO.search(relacao["tipo"] or "") and len(relacao["urls"]) == 1:
                unir(slug_do_jogo(jogo["url"]), slug_do_jogo(relacao["urls"][0]))

    return {slug: raiz(slug) for slug in representantes.keys() | representantes.values()}


def ler_recorte(arquivo):
    recorte = json.loads(arquivo.read_text(encoding="utf-8"))
    registros = recorte["dados"]
    total = recorte["total"]
    if total != len(registros):
        raise ValueError(f"Recorte incompleto: {len(registros)} de {total} entradas")
    jogos = []
    slugs = set()
    for registro in registros:
        slug = slug_do_jogo(registro["url"])
        nota, votos, capa = (registro[chave] for chave in ("nota", "votos", "capa"))
        if slug in slugs or not 0.5 <= nota <= 5 or not isinstance(votos, int) or votos <= 0:
            raise ValueError(f"Nota, votos ou endereço inválidos: {slug}")
        if not CAPA_IGDB.fullmatch(capa or ""):
            raise ValueError(f"Capa inválida: {slug}")
        slugs.add(slug)
        extra = any(EXTRA.search(relacao["tipo"] or "") for relacao in registro["relations"])
        if extra or slug in COLETANEAS:
            continue
        jogos.append({
            "titulo": registro["titulo"],
            "ano": registro["ano"],
            "nota": nota,
            "votos": votos,
            "url": urljoin(ORIGEM, registro["url"]),
            "capa": capa,
        })
    return jogos, registros, {"titulo": "Backloggd", "url": f"{ORIGEM}/games/lib/rating/", "data": recorte["data"]}, total


def importar(arquivo, top):
    grupos = json.loads((PROJETO / "scripts" / "edicoes.json").read_text(encoding="utf-8"))
    if arquivo.suffix == ".json":
        jogos, registros, fonte, total = ler_recorte(arquivo)
    else:
        jogos = ler_jogos(arquivo)
        registros = []
        fonte = {"titulo": "Nycia PF · Kaggle", "url": FONTE, "mes": "novembro de 2025"}
        total = len(jogos)
    por_slug = agrupar_edicoes(grupos, registros)

    jogos.sort(key=lambda j: (-j["nota"], j["titulo"].casefold(), j["url"]))
    recorte = jogos[:top]
    for posicao, jogo in enumerate(recorte, 1):
        jogo["pos"] = posicao
        jogo["nota"] = round(jogo["nota"], 4)
        slug = URL_JOGO.fullmatch(jogo["url"])[1]
        if slug in por_slug:
            jogo["grupo"] = por_slug[slug]
    return {
        "fonte": fonte,
        "totalFonte": total,
        "jogos": recorte,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivo", type=Path)
    parser.add_argument("--top", type=int, default=400)
    parser.add_argument("--saida", type=Path, default=PROJETO / "data.json")
    args = parser.parse_args()
    if args.top <= 0:
        parser.error("--top deve ser maior que zero")
    try:
        dados = importar(args.arquivo, args.top)
    except (OSError, ValueError) as erro:
        parser.exit(1, f"{erro}\n")
    args.saida.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f'{len(dados["jogos"])} jogos de {dados["totalFonte"]} entradas com nota e votos.')


if __name__ == "__main__":
    main()
