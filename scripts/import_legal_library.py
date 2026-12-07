#!/usr/bin/env python3
"""Import numbered articles from official AEBOE consolidated legislation.
Scope is numbered articles only, not preambles/dispositions, with structural checks.
All eight files must pass validation before replacing the local library.
"""
import datetime
import hashlib
import json
import re
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from import_constitution import tag, key

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "leyes"
LAWS = [
    ("codigo-penal", "BOE-A-1995-25444", "Código Penal · LO 10/1995", 550, [1,5,14,16,20,27,32,130,138,178,234,368,379,383,384,404,419]),
    ("procedimiento", "BOE-A-2015-10565", "Procedimiento administrativo · Ley 39/2015", 125, [1,14,21,24,30,31,32,112,121,122,123,125]),
    ("regimen-local", "BOE-A-1985-5392", "Régimen local · Ley 7/1985", 100, [7,11,19,20,25,26,27,49]),
    ("seguridad-ciudadana", "BOE-A-2015-3442", "Seguridad ciudadana · LO 4/2015", 50, [1,16,20,35,36,37,39,50]),
    ("fuerzas-seguridad", "BOE-A-1986-6859", "Fuerzas y Cuerpos de Seguridad · LO 2/1986", 50, [1,5,51,52,53,54]),
    ("riesgos-laborales", "BOE-A-1995-24292", "Prevención de riesgos laborales · Ley 31/1995", 50, [14,15,16,18,19,34,35,36,37,38,39]),
    ("coordinacion-madrid", "BOE-A-2018-7516", "Coordinación de Policías Locales de Madrid · Ley 1/2018", 35, [1,2,3,4,5,6,7,8]),
    ("disciplina", "BOE-A-2010-8115", "Régimen disciplinario · LO 4/2010", 40, [1,2,3,4,5,6,7,8,9,10]),
]
DATE = re.compile(r"^\d{8}$")
ARTICLE = re.compile(r"^art[ií]culo\s+(\d+)(?:\s*(bis|ter|quater|quinquies|sexies|septies|octies|nonies|decies|undecies|duodecies))?\b", re.I)

def normalized(value):
    return "".join(ch for ch in unicodedata.normalize("NFKD", value) if not unicodedata.combining(ch)).casefold()

WORD_NUMBERS = {word: str(i+1) for i, word in enumerate(["primero","segundo","tercero","cuarto","quinto","sexto","septimo","octavo","noveno","diez","once","doce","trece","catorce","quince","dieciseis","diecisiete","dieciocho","diecinueve","veinte","veintiuno","veintidos","veintitres","veinticuatro","veinticinco","veintiseis","veintisiete","veintiocho","veintinueve","treinta","treinta y uno","treinta y dos","treinta y tres","treinta y cuatro","treinta y cinco","treinta y seis","treinta y siete","treinta y ocho","treinta y nueve","cuarenta","cuarenta y uno","cuarenta y dos","cuarenta y tres","cuarenta y cuatro","cuarenta y cinco","cuarenta y seis","cuarenta y siete","cuarenta y ocho","cuarenta y nueve","cincuenta","cincuenta y uno","cincuenta y dos","cincuenta y tres","cincuenta y cuatro"])}

def parse_law(data, lawid, title, minimum, required, as_of):
    root = ET.fromstring(data)
    articles = []
    seen = set()
    for block in root.iter():
        if tag(block) != "bloque":
            continue
        bid = block.get("id", "")
        heading = block.get("titulo", "")
        match = ARTICLE.match(normalized(heading.strip()))
        # BOE anchors encode Latin suffixes consistently even if the display
        # title uses accented forms such as "quáter" or punctuation.
        anchor_match = re.fullmatch(r"a(\d+)(bis|ter|quater|quinquies|sexies|septies|octies|nonies|decies|undecies|duodecies)", normalized(bid))
        if anchor_match and match and anchor_match.group(1) == match.group(1):
            match = anchor_match
        if match:
            number = match.group(1) + (" " + match.group(2).lower() if match.group(2) else "")
        else:
            word = normalized(heading.strip()).removeprefix("articulo ").strip(" .")
            number = WORD_NUMBERS.get(word)
            if not number or not normalized(heading.strip()).startswith("articulo "):
                continue
        expiration = block.get("fecha_caducidad", "")
        if expiration and expiration <= as_of:
            continue
        versions = [v for v in block if tag(v) == "version"
                    and DATE.fullmatch(v.get("fecha_publicacion", ""))
                    and v.get("fecha_publicacion") <= as_of
                    and (not v.get("fecha_vigencia") or v.get("fecha_vigencia") <= as_of)]
        if not versions:
            continue
        v = max(versions, key=lambda x: (x.get("fecha_publicacion", ""), x.get("fecha_vigencia", "")))
        paragraphs, notes = [], []
        for child in v:
            if tag(child) not in ("p","h2","h3","h4","h5","blockquote","div","ul","ol","table"):
                continue
            txt = key("".join(child.itertext()))
            if not txt:
                continue
            css = child.get("class", "").lower()
            if "nota" in css or re.match(r"^Se (modifica|añade|deroga|suprime|declara|actualiza|corrige)\b", txt, re.I):
                notes.append(txt)
            else:
                paragraphs.append(txt)
        if not paragraphs:
            continue
        if number in seen:
            raise ValueError(f"{lawid}: duplicate article {number}, anchor {bid}")
        seen.add(number)
        articles.append({"number":number,"anchor":bid,"title":heading,"publication":v.get("fecha_publicacion"),"paragraphs":paragraphs,"notes":notes})
    if len(articles) < minimum:
        raise ValueError(f"{lawid}: only {len(articles)} articles (minimum {minimum})")
    missing = [str(n) for n in required if str(n) not in seen]
    if missing:
        raise ValueError(f"{lawid}: missing anchors for {missing}")
    return {"law":lawid,"title":title,"source":f"https://www.boe.es/buscar/act.php?id={lawid}",
            "asOf":as_of,"sha256":hashlib.sha256(data).hexdigest(),
            "scope":"numbered-articles","articles":articles}

def main():
    as_of = datetime.date.today().strftime("%Y%m%d")
    results = []
    for slug, lawid, title, minimum, required in LAWS:
        url = f"https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/{lawid}/texto"
        req = urllib.request.Request(url, headers={"Accept":"application/xml", "User-Agent":"OpositorPro/1.0 legal reference"})
        with urllib.request.urlopen(req,timeout=60) as response:
            data = response.read(16_000_001)
        if len(data) > 16_000_000:
            raise ValueError(f"{lawid}: response too large")
        corpus = parse_law(data, lawid, title, minimum, required, as_of)
        encoded = json.dumps(corpus, ensure_ascii=False, separators=(",",":"))+"\n"
        results.append((slug,corpus,encoded))
        print(f"{slug}: {len(corpus['articles'])} numbered articles, {len(encoded.encode('utf-8'))} bytes")
    OUT.mkdir(exist_ok=True)
    index = []
    for slug,corpus,encoded in results:
        dest=OUT/f"{slug}.json"
        tmp=dest.with_suffix(".tmp")
        tmp.write_text(encoded,encoding="utf-8")
        tmp.replace(dest)
        index.append({"slug":slug,"law":corpus["law"],"title":corpus["title"],"source":corpus["source"],
                      "count":len(corpus["articles"]),"asOf":as_of,"sha256":hashlib.sha256(encoded.encode("utf-8")).hexdigest()})
    tmp=OUT/"index.tmp"
    tmp.write_text(json.dumps({"asOf":as_of,"scope":"numbered-articles","laws":index},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(OUT/"index.json")
    print("All 8 sources passed structural checks; human legal review remains pending.")

if __name__ == "__main__":
    main()
