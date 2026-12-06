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
EXTRA = re.compile(r"\b(expansion|dlc|mod|fork|add-on|addon|update)\b", re.I)
COLETANEAS = {
    "ace-attorney-investigations-collection",
    "anthology-of-the-killer",
    "batman-arkham-collection",
    "bioshock-the-collection",
    "castlevania-dominus-collection",
    "castlevania-requiem-symphony-of-the-night-and-rondo-of-blood",
    "dark-souls-trilogy",
    "hitman-trilogy--1",
    "hitman-world-of-assassination",
    "higurashi-when-they-cry",
    "higurashi-when-they-cry-kai",
    "kingdom-hearts-hd-1-dot-5-plus-2-dot-5-remix",
    "kingdom-hearts-hd-2-dot-5-remix",
    "kingdom-hearts-the-story-so-far",
    "kingdom-hearts-all-in-one-package",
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
    "super-mario-galaxy-plus-super-mario-galaxy-2",
    "sonic-x-shadow-generations",
    "the-great-ace-attorney-chronicles",
    "the-ico-and-shadow-of-the-colossus-collection",
    "the-legend-of-zelda-collectors-edition",
    "the-orange-box",
    "the-walking-dead-the-telltale-definitive-series",
    "uncharted-legacy-of-thieves-collection",
    "umineko-no-naku-koro-ni",
    "umineko-no-naku-koro-ni-chiru",
    "umineko-when-they-cry-answer-arcs",
    "umineko-when-they-cry-question-arcs",
}
COMPLEMENTOS_AVULSOS = {
    "alan-wake-ii-deluxe-upgrade", "alan-wake-2-deluxe-upgrade",
    "cyberpunk-2077-2-dot-0-update", "the-witcher-3-wild-hunt-free-next-gen-update",
}
# A relação de origem destas fichas aponta para outro capítulo ou para a obra completa.
RELACOES_DISTINTAS = {
    ("street-fighter-iii-3rd-strike", "street-fighter-iii-2nd-impact-giant-attack"),
    ("fate-slash-stay-night-realta-nua-heavens-feel", "fate-slash-stay-night-realta-nua"),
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
                par = slug_do_jogo(jogo["url"]), slug_do_jogo(relacao["urls"][0])
                if par not in RELACOES_DISTINTAS:
                    unir(*par)

    return {slug: raiz(slug) for slug in representantes.keys() | representantes.values()}


def ler_recorte(arquivo):
    recorte = json.loads(arquivo.read_text(encoding="utf-8"))
    registros = recorte["dados"]
    total = recorte["total"]
    if total != len(registros):
        raise ValueError(f"Recorte incompleto: {len(registros)} de {total} entradas")
    registros = [*registros, *recorte.get("complementares", [])]
    jogos = []
    slugs = set()
    for i, registro in enumerate(registros):
        slug = slug_do_jogo(registro["url"])
        nota, votos, capa = (registro[chave] for chave in ("nota", "votos", "capa"))
        if slug in slugs or not 0.5 <= nota <= 5 or not isinstance(votos, int) or votos <= 0:
            raise ValueError(f"Nota, votos ou endereço inválidos: {slug}")
        if not CAPA_IGDB.fullmatch(capa or ""):
            raise ValueError(f"Capa inválida: {slug}")
        slugs.add(slug)
        extra = any(EXTRA.search(relacao["tipo"] or "") for relacao in registro["relations"])
        if extra or slug in COLETANEAS or slug in COMPLEMENTOS_AVULSOS:
            continue
        jogos.append({
            "titulo": registro["titulo"],
            "ano": registro["ano"],
            "nota": nota,
            "votos": votos,
            "url": urljoin(ORIGEM, registro["url"]),
            "capa": capa,
            "posFonte": i + 1 if i < total else None,
            **({"remake": True} if any(r["tipo"] == "A remake of" for r in registro["relations"]) else {}),
        })
    por_slug = {slug_do_jogo(j["url"]): j for j in jogos}
    for edicao in recorte.get("edicoesIncluidas", []):
        base = por_slug.get(slug_do_jogo(edicao["base"]))
        alias = slug_do_jogo(edicao["url"])
        if alias in slugs:
            raise ValueError(f"Edição já contabilizada: {alias}")
        slugs.add(alias)
        if base:
            base.setdefault("incluidas", []).append({"titulo": edicao["titulo"], "url": urljoin(ORIGEM, edicao["url"])})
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
    if registros:
        candidatos = [j for j in jogos if j["posFonte"] is not None][:top]
        familias = {por_slug.get(slug_do_jogo(j["url"])) for j in candidatos} - {None}
        adicionais = [j for j in jogos if j["posFonte"] is None and por_slug.get(slug_do_jogo(j["url"])) in familias]
        recorte = candidatos + adicionais
    else:
        recorte = jogos[:top]
    for posicao, jogo in enumerate(recorte, 1):
        jogo["pos"] = posicao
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
    print(f'{len(dados["jogos"])} fichas independentes importadas. Recorte inicial de {dados["totalFonte"]} entradas.')


if __name__ == "__main__":
    main()
