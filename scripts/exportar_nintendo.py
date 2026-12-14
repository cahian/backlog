#!/usr/bin/env python3
"""Exporta a ficha Nintendo compartilhável com a Gamelist."""

import argparse
import json
import re
import unicodedata
from pathlib import Path

PROJETO = Path(__file__).resolve().parents[1]
PLATAFORMAS_NINTENDO = {
    "Nintendo Switch 2", "Nintendo Switch", "Nintendo 3DS", "New Nintendo 3DS",
    "Nintendo DSi", "Nintendo DS", "Wii", "Wii U", "Game Boy Advance",
    "Nintendo GameCube", "Nintendo 64", "Super Nintendo Entertainment System",
    "Super Famicom", "Nintendo Entertainment System", "Family Computer Disk System",
    "Game Boy Color", "Game Boy", "Family Computer", "64DD", "Satellaview",
    "Nintendo Virtual Boy", "Game & Watch", "Pokemon Mini",
}


def slug(url):
    return url.rstrip("/").split("/")[-1]


def normalizar(texto):
    texto = unicodedata.normalize("NFKD", texto or "")
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", texto.lower()).strip()


def exportar(arquivo):
    dados = json.loads(arquivo.read_text(encoding="utf-8"))
    grupos = {}
    for jogo in dados["jogos"]:
        chave = jogo.get("grupo") or slug(jogo["url"])
        grupos.setdefault(chave, []).append(jogo)

    catalogo = []
    for chave, versoes in grupos.items():
        plataformas = sorted({p for v in versoes for p in v.get("plataformas", [])})
        if not PLATAFORMAS_NINTENDO.intersection(plataformas):
            continue
        versoes = sorted(versoes, key=lambda v: (-v["votos"], v.get("pos", 0)))
        principal = versoes[0]
        votos = sum(v["votos"] for v in versoes)
        nota = sum(v["nota"] * v["votos"] for v in versoes) / votos
        titulos = {v["titulo"] for v in versoes}
        slugs = {slug(v["url"]) for v in versoes}
        for versao in versoes:
            for incluida in versao.get("incluidas", []):
                titulos.add(incluida["titulo"])
                slugs.add(slug(incluida["url"]))
        completa = sorted({p for v in versoes for p in v.get("fisica", [])})
        download = sorted({p for v in versoes for p in v.get("fisicaDownload", [])})
        incerta = sorted({p for v in versoes for p in v.get("fisicaIncerta", [])})
        ptbr = "dublagem" if any(v.get("ptbr") == "dublagem" for v in versoes) else (
            "legenda" if any(v.get("ptbr") == "legenda" for v in versoes) else ""
        )
        catalogo.append({
            "slug": chave,
            "slugs": sorted(slugs),
            "title": principal["titulo"],
            "titles": sorted(titulos),
            "url": principal["url"],
            "platforms": plataformas,
            "physicalComplete": completa,
            "physicalDownload": download,
            "physicalUnconfirmed": incerta,
            "physicalStatus": "complete" if completa else "download" if download else "unconfirmed" if incerta else "unknown",
            "ptbr": ptbr,
        })

    conteudo = json.dumps(catalogo, ensure_ascii=False, separators=(",", ":"))
    js = f'''(function(root) {{
  const games = {conteudo};
  const normalize = value => String(value || '').normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const bySlug = Object.create(null), byTitle = Object.create(null);
  for (const game of games) {{
    for (const value of game.slugs) bySlug[value] ||= game;
    for (const value of game.titles) byTitle[normalize(value)] ||= game;
  }}
  root.NintendoCatalog = {{ games, bySlug, byTitle, normalize, find(slug, title) {{ return bySlug[slug] || byTitle[normalize(title)] || null; }} }};
}})(typeof window === 'undefined' ? globalThis : window);
'''
    return js, len(catalogo)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--entrada", type=Path, default=PROJETO / "data.json")
    parser.add_argument("--saida", type=Path, default=PROJETO / "nintendo-catalog.js")
    args = parser.parse_args()
    js, total = exportar(args.entrada)
    args.saida.write_text(js, encoding="utf-8")
    print(f"{total} grupos Nintendo exportados para {args.saida}")


if __name__ == "__main__":
    main()
