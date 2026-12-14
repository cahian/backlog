#!/usr/bin/env python3
"""Gera data.json a partir de um recorte do Backloggd em JSON ou do CSV histórico."""

import argparse
import csv
import json
from collections import defaultdict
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
    "apollo-justice-ace-attorney-trilogy",
    "assassins-creed-ezio-trilogy",
    "assassins-creed-the-ezio-collection",
    "batman-arkham-collection",
    "batman-arkham-trilogy",
    "bioshock-the-collection",
    "borderlands-the-handsome-collection",
    "capcom-fighting-collection",
    "capcom-fighting-collection-2",
    "castlevania-advance-collection",
    "castlevania-dominus-collection",
    "castlevania-requiem-symphony-of-the-night-and-rondo-of-blood",
    "cube-escape-collection",
    "dark-souls-trilogy",
    "devil-may-cry-hd-collection",
    "doom-plus-doom-ii",
    "final-fantasy-pixel-remaster-collection",
    "final-fantasy-x-slash-x-2-hd-remaster",
    "god-of-war-collection",
    "grand-theft-auto-episodes-from-liberty-city",
    "halo-the-master-chief-collection",
    "higurashi-when-they-cry",
    "higurashi-when-they-cry-kai",
    "hitman-trilogy--1",
    "hitman-world-of-assassination",
    "hotline-miami-collection",
    "jak-and-daxter-collection",
    "kingdom-hearts-all-in-one-package",
    "kingdom-hearts-hd-1-dot-5-plus-2-dot-5-remix",
    "kingdom-hearts-hd-2-dot-5-remix",
    "kingdom-hearts-the-story-so-far",
    "kirbys-dream-collection-special-edition",
    "lisa-definitive-edition",
    "marvel-vs-capcom-fighting-collection-arcade-classics",
    "mass-effect-legendary-edition",
    "mass-effect-trilogy",
    "mega-man-battle-network-legacy-collection",
    "mega-man-star-force-legacy-collection",
    "mega-man-x-collection",
    "mega-man-x-legacy-collection",
    "mega-man-zero-collection",
    "mega-man-zero-slash-zx-legacy-collection",
    "metal-gear-solid-hd-collection",
    "metal-gear-solid-hd-edition-2-and-3",
    "metal-gear-solid-master-collection-volume-1",
    "metal-gear-solid-master-collection-volume-2--1",
    "metal-gear-solid-the-legacy-collection",
    "metal-gear-solid-v-ground-zeroes-plus-the-phantom-pain",
    "metal-gear-solid-v-the-definitive-experience",
    "metal-slug-anthology",
    "metro-redux",
    "metroid-prime-trilogy",
    "phoenix-wright-ace-attorney-trilogy",
    "phoenix-wright-ace-attorney-trilogy-hd",
    "pikmin-1-plus-2-bundle",
    "portal-companion-collection",
    "rare-replay",
    "ratchet-and-clank-collection",
    "sonic-mega-collection",
    "sonic-mega-collection-plus",
    "sonic-x-shadow-generations",
    "starcraft-ii-trilogy",
    "suikoden-i-and-ii-hd-remaster-gate-rune-and-dunan-unification-wars",
    "super-mario-all-stars",
    "super-mario-all-stars-plus-super-mario-world",
    "super-mario-galaxy-plus-super-mario-galaxy-2",
    "super-monkey-ball-deluxe",
    "super-nes-classic-edition",
    "the-great-ace-attorney-chronicles",
    "the-ico-and-shadow-of-the-colossus-collection",
    "the-legend-of-zelda-collectors-edition",
    "the-orange-box",
    "the-sly-collection",
    "the-walking-dead-the-telltale-definitive-series",
    "the-walking-dead-the-telltale-series-collection--1",
    "the-yakuza-remastered-collection",
    "tony-hawks-pro-skater-1-plus-2",
    "umineko-no-naku-koro-ni",
    "umineko-no-naku-koro-ni-chiru",
    "umineko-when-they-cry-answer-arcs",
    "umineko-when-they-cry-question-arcs",
    "uncharted-legacy-of-thieves-collection",
    "uncharted-the-nathan-drake-collection",
    "wii-sports-plus-wii-sports-resort",
}
COMPLEMENTOS_AVULSOS = {
    "alan-wake-ii-deluxe-upgrade", "alan-wake-2-deluxe-upgrade",
    "cyberpunk-2077-2-dot-0-update", "the-witcher-3-wild-hunt-free-next-gen-update",
}
FERRAMENTAS = {"archipelago--6", "flipnote-studio"}
# A relação de origem destas fichas aponta para outro capítulo ou para a obra completa.
RELACOES_DISTINTAS = {
    ("gran-turismo-4", "gran-turismo-4-prologue"),
    ("unreal-tournament-2004", "unreal-tournament-2003"),
    ("street-fighter-iii-3rd-strike", "street-fighter-iii-2nd-impact-giant-attack"),
    ("fate-slash-stay-night-realta-nua-heavens-feel", "fate-slash-stay-night-realta-nua"),
    ("fate-slash-stay-night-realta-nua-unlimited-blade-works", "fate-slash-stay-night-realta-nua"),
    ("fate-slash-stay-night-realta-nua-fate", "fate-slash-stay-night-realta-nua"),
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


def relacoes_de_edicao(registros):
    for jogo in registros:
        for relacao in jogo["relations"]:
            if EDICAO.search(relacao["tipo"] or "") and len(relacao["urls"]) == 1:
                par = slug_do_jogo(jogo["url"]), slug_do_jogo(relacao["urls"][0])
                if par not in RELACOES_DISTINTAS:
                    yield par


def fichas_excluidas(registros):
    excluidas = COLETANEAS | COMPLEMENTOS_AVULSOS | FERRAMENTAS | {
        slug_do_jogo(j["url"]) for j in registros if any(EXTRA.search(r["tipo"] or "") for r in j["relations"])
    }
    derivadas = defaultdict(set)
    for edicao, base in relacoes_de_edicao(registros):
        derivadas[base].add(edicao)
    pendentes = list(excluidas)
    while pendentes:
        novas = derivadas.get(pendentes.pop(), set()) - excluidas
        excluidas.update(novas)
        pendentes.extend(novas)
    return excluidas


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
    for edicao, base in relacoes_de_edicao(registros):
        unir(edicao, base)

    return {slug: raiz(slug) for slug in representantes.keys() | representantes.values()}


def ler_recorte(arquivo, nintendo_arquivo=None):
    recorte = json.loads(arquivo.read_text(encoding="utf-8"))
    dados = recorte["dados"]
    total = recorte["total"]
    if total != len(dados):
        raise ValueError(f"Recorte incompleto: {len(dados)} de {total} entradas")
    registros = [*dados, *recorte.get("complementares", [])]
    fonte_nintendo = None
    if nintendo_arquivo:
        fonte_nintendo = json.loads(nintendo_arquivo.read_text(encoding="utf-8"))
        posicoes = {
            slug_do_jogo(jogo["url"]): jogo["posicao"]
            for jogo in fonte_nintendo.get("posicoes", [])
        }
        por_slug_origem = {slug_do_jogo(jogo["url"]): jogo for jogo in registros}
        for slug, posicao in posicoes.items():
            jogo = por_slug_origem.get(slug)
            if not jogo:
                continue
            jogo["posNintendoFonte"] = posicao
            jogo["plataformas"] = sorted(set(jogo.get("plataformas", [])) | {"Nintendo Switch"})
        existentes = set(por_slug_origem)
        for jogo in fonte_nintendo.get("dados", []):
            slug = slug_do_jogo(jogo["url"])
            if slug in existentes:
                continue
            registros.append(jogo)
            existentes.add(slug)
    excluidas = fichas_excluidas(registros)
    jogos = []
    slugs = set()
    aliases = list(recorte.get("edicoesIncluidas", []))
    for i, registro in enumerate(registros):
        slug = slug_do_jogo(registro["url"])
        if registro.get("edicaoDe"):
            aliases.append({"titulo": registro["titulo"], "url": registro["url"], "base": registro["edicaoDe"]})
            continue
        nota, votos, capa = (registro[chave] for chave in ("nota", "votos", "capa"))
        if slug in slugs or not 0.5 <= nota <= 5 or not isinstance(votos, int) or votos <= 0:
            raise ValueError(f"Nota, votos ou endereço inválidos: {slug}")
        if not CAPA_IGDB.fullmatch(capa or ""):
            raise ValueError(f"Capa inválida: {slug}")
        slugs.add(slug)
        if slug in excluidas:
            continue
        jogos.append({
            "titulo": registro["titulo"],
            "ano": registro["ano"],
            "nota": nota,
            "votos": votos,
            "url": urljoin(ORIGEM, registro["url"]),
            "capa": capa,
            "posFonte": i + 1 if i < total else None,
            **({"posNintendoFonte": registro["posNintendoFonte"]} if registro.get("posNintendoFonte") else {}),
            **({"backloggdId": registro["backloggdId"]} if registro.get("backloggdId") else {}),
            **{k: registro[k] for k in ("generos", "plataformas", "empresas") if registro.get(k)},
            **({"remake": True} if any(r["tipo"] == "A remake of" for r in registro["relations"]) else {}),
        })
    por_slug = {slug_do_jogo(j["url"]): j for j in jogos}
    for edicao in aliases:
        base = por_slug.get(slug_do_jogo(edicao["base"]))
        alias = slug_do_jogo(edicao["url"])
        if alias in slugs:
            raise ValueError(f"Edição já contabilizada: {alias}")
        slugs.add(alias)
        if base:
            base.setdefault("incluidas", []).append({"titulo": edicao["titulo"], "url": urljoin(ORIGEM, edicao["url"])})
    fonte = {"titulo": "Backloggd · Top Rated", "url": f"{ORIGEM}/games/lib/rating/", "data": recorte["data"]}
    if fonte_nintendo:
        fonte["reforcoNintendo"] = {
            "titulo": fonte_nintendo.get("fonte", "Backloggd Top Rated filtrado por Nintendo Switch"),
            "url": fonte_nintendo["url"],
            "data": fonte_nintendo["data"],
            "posicoesColetadas": fonte_nintendo.get("posicoesColetadas", len(fonte_nintendo.get("posicoes", []))),
            "fichasDetalhadas": len(fonte_nintendo.get("dados", [])),
        }
    return jogos, registros, fonte, total, recorte.get("limite")


def importar(arquivo, top, nintendo_arquivo=None):
    grupos = json.loads((PROJETO / "scripts" / "edicoes.json").read_text(encoding="utf-8"))
    if arquivo.suffix == ".json":
        jogos, registros, fonte, total, limite = ler_recorte(arquivo, nintendo_arquivo)
    else:
        jogos = ler_jogos(arquivo)
        registros = []
        fonte = {"titulo": "Nycia PF · Kaggle", "url": FONTE, "mes": "novembro de 2025"}
        total = len(jogos)
        limite = None
    por_slug = agrupar_edicoes(grupos, registros)

    jogos.sort(key=lambda j: (-j["nota"], j["titulo"].casefold(), j["url"]))
    if registros:
        if nintendo_arquivo and top is None:
            # Conserva também as fichas fora do Top 1.000 para poder reexibi-las
            # alterando o filtro programático da página.
            recorte = jogos
            candidatos = jogos
        else:
            candidatos = [j for j in jogos if j["posFonte"] is not None][:top]
        def familia(url):
            slug = slug_do_jogo(url)
            return por_slug.get(slug, slug)

        if not (nintendo_arquivo and top is None):
            familias = {familia(j["url"]) for j in candidatos}
            if top is None:
                familias.update(familia(j["edicaoDe"]) for j in registros[:total] if j.get("edicaoDe"))
            adicionais = [j for j in jogos if j["posFonte"] is None and familia(j["url"]) in familias]
            recorte = candidatos + adicionais
    else:
        recorte = jogos[:top if top is not None else 400]
    metadados_br_path = PROJETO / "scripts" / "metadados_br.json"
    metadados_br = json.loads(metadados_br_path.read_text(encoding="utf-8")) if metadados_br_path.exists() else {}
    for posicao, jogo in enumerate(recorte, 1):
        jogo["pos"] = posicao
        slug = URL_JOGO.fullmatch(jogo["url"])[1]
        if slug in por_slug:
            jogo["grupo"] = por_slug[slug]
        chave = jogo.get("grupo", slug)
        extra = metadados_br.get(chave) or metadados_br.get(slug)
        if extra:
            if extra.get("ptbr"):
                jogo["ptbr"] = extra["ptbr"]
            if extra.get("fisica"):
                jogo["fisica"] = extra["fisica"]
            if extra.get("fisicaDownload"):
                jogo["fisicaDownload"] = extra["fisicaDownload"]
            if extra.get("fisicaIncerta"):
                jogo["fisicaIncerta"] = extra["fisicaIncerta"]
            if extra.get("fisicaSemPtbr"):
                jogo["fisicaSemPtbr"] = True
    if limite and top is None:
        distintos = len({j.get("grupo", j["url"]) for j in recorte})
        if distintos < limite:
            raise ValueError(f"O recorte produziu {distintos} jogos distintos para um Top {limite}.")
    return {
        "fonte": fonte,
        "totalFonte": total,
        **({"limite": limite} if limite else {}),
        "jogos": recorte,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("arquivo", type=Path)
    parser.add_argument("--top", type=int)
    parser.add_argument("--nintendo", type=Path, help="Recorte complementar do Top Rated filtrado por Nintendo")
    parser.add_argument("--saida", type=Path, default=PROJETO / "data.json")
    args = parser.parse_args()
    if args.top is not None and args.top <= 0:
        parser.error("--top deve ser maior que zero")
    try:
        dados = importar(args.arquivo, args.top, args.nintendo)
    except (OSError, ValueError) as erro:
        parser.exit(1, f"{erro}\n")
    args.saida.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f'{len(dados["jogos"])} fichas independentes importadas. Recorte inicial de {dados["totalFonte"]} entradas.')


if __name__ == "__main__":
    main()
