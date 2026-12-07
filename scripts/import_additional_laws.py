#!/usr/bin/env python3
"""Stage a second legal corpus without touching the released library.
Numbered articles only. Manual verification of annexes and dispositions required.
"""
import datetime
import hashlib
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from import_legal_library import parse_law, WORD_NUMBERS, normalized, tag

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "leyes-ampliadas"
LAWS = [["estatuto-madrid","BOE-A-1983-6317","Estatuto de Autonomía de Madrid · LO 3/1983",55,[1,8,9,18,19,20]],["capitalidad","BOE-A-2006-12057","Capitalidad de Madrid · Ley 22/2006",45,[1,9,10,11,14,17,19]],["igualdad","BOE-A-2007-6115","Igualdad efectiva · LO 3/2007",70,[3,6,7,8,9,10,11,51]],["violencia-genero","BOE-A-2004-21760","Protección integral frente a violencia de género · LO 1/2004",65,[1,2,3,17,18,19,20,31,32]],["derechos-lgtbi","BOE-A-2023-5366","Igualdad y derechos LGTBI · Ley 4/2023",75,[1,2,3,62,63]],["trafico","BOE-A-2015-11722","Tráfico y seguridad vial · RDL 6/2015",100,[1,7,14,53,75,76,77,80,104,105]],["circulacion","BOE-A-2003-23514","Reglamento General de Circulación · RD 1428/2003",150,[1,3,20,129,132,133]],["extranjeria","BOE-A-2000-544","Extranjería · LO 4/2000",65,[1,3,4,13,14,25,30]]]
# Estatuto: headings may use written numbers rather than Arabic digits.
for ten, prefix in [(50, "cincuenta"), (60, "sesenta"), (70, "setenta"), (80, "ochenta"), (90, "noventa")]:
    WORD_NUMBERS[prefix] = str(ten)
    for n, unit in enumerate(["uno","dos","tres","cuatro","cinco","seis","siete","ocho","nueve"],1):
        WORD_NUMBERS[prefix+" y "+unit] = str(ten+n)
WORD_NUMBERS["cien"] = "100"


def circulation_main_text(data):
    """The RGC annex II restarts article numbering at 1.
    Keep the main regulation only; annexes are explicitly out of scope.
    """
    root = ET.fromstring(data)
    blocks = [b for b in root.iter() if tag(b) == "bloque"]
    end = next((i for i,b in enumerate(blocks) if normalized(b.get("titulo","")).strip().startswith("anexo i") or b.get("id","") == "ani"), None)
    if end is None:
        raise ValueError("RGC: annex boundary not found")
    if not any(b.get("id")=="a173" for b in blocks[:end]):
        raise ValueError("RGC: main article 173 missing before annex")
    omit=set(blocks[end:])
    parents={child:parent for parent in root.iter() for child in parent}
    for b in omit:
        parent=parents.get(b)
        if parent is not None:
            parent.remove(b)
    print(f"RGC: explicit annex boundary; {len(omit)} blocks excluded",flush=True)
    return ET.tostring(root,encoding="utf-8")


def normalize_dotted_article_anchors(data):
    """Keep actual BOE anchor IDs while disambiguating headings such as 2.bis."""
    root = ET.fromstring(data)
    for block in root.iter():
        if tag(block) != "bloque":
            continue
        anchor=block.get("id","")
        match=re.fullmatch(r"a(\d+)[._-](bis|ter|quater|quinquies|sexies|septies|octies|nonies|decies|undecies|duodecies)",normalized(anchor))
        if not match:
            continue
        heading=block.get("titulo","")
        head=re.match(r"^articulo\s+(\d+)\b",normalized(heading.strip()))
        if not head or head.group(1)!=match.group(1):
            raise ValueError(f"Unexpected heading for {anchor}: {heading}")
        block.set("titulo","Artículo "+match.group(1)+" "+match.group(2))
        print(f"Disambiguated article heading for anchor {anchor}",flush=True)
    return ET.tostring(root,encoding="utf-8")

def main():
    as_of = datetime.date.today().strftime("%Y%m%d")
    results = []
    for slug, lawid, title, minimum, required in LAWS:
        url = f"https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/{lawid}/texto"
        req = urllib.request.Request(url, headers={"Accept":"application/xml", "User-Agent":"OpositorPro/1.0 legal reference"})
        with urllib.request.urlopen(req,timeout=60) as response:
            data = response.read(16_000_001)
        if len(data)>16_000_000:
            raise ValueError(f"{lawid}: response too large")
        payload=circulation_main_text(data) if slug=='circulacion' else data
        if slug=='extranjeria':
            payload=normalize_dotted_article_anchors(payload)
        corpus = parse_law(payload, lawid, title, minimum, required, as_of)
        corpus['sha256']=hashlib.sha256(data).hexdigest()
        if slug=='circulacion':
            corpus['scopeNote']='Cuerpo principal del reglamento; anexos y disposiciones no incluidos.'
        encoded = json.dumps(corpus, ensure_ascii=False, separators=(",",":"))+"\n"
        results.append((slug,corpus,encoded))
        print(f"{slug}: {len(corpus['articles'])} numbered articles",flush=True)
    OUT.mkdir(exist_ok=True)
    catalog=[]
    for slug,corpus,encoded in results:
        dest=OUT/f"{slug}.json"
        tmp=dest.with_suffix(".tmp")
        tmp.write_text(encoded,encoding="utf-8")
        tmp.replace(dest)
        catalog.append({"slug":slug,"law":corpus["law"],"title":corpus["title"],"source":corpus["source"],
                        "count":len(corpus["articles"]),"asOf":as_of,"sha256":hashlib.sha256(encoded.encode("utf-8")).hexdigest()})
    tmp=OUT/"index.tmp"
    tmp.write_text(json.dumps({"asOf":as_of,"scope":"numbered-articles","laws":catalog},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(OUT/"index.json")
    print("Eight new corpora passed structural checks; legal and UI review required.")

if __name__=="__main__":
    main()
