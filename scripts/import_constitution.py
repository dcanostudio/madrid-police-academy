#!/usr/bin/env python3
"""Generate a read-only constitutional corpus from the official AEBOE API.
Fails closed: no replacement of the existing JSON unless all expected blocks exist.
Consolidated text is informative; official publication remains authoritative.
"""
import datetime
import hashlib
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

LAW = "BOE-A-1978-31229"
URL = f"https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/{LAW}/texto"
SOURCE = f"https://www.boe.es/buscar/act.php?id={LAW}"
OUTPUT = Path(__file__).resolve().parents[1] / "constitution.json"

def tag(node):
    return node.tag.rsplit("}", 1)[-1]

def key(s):
    return re.sub(r"\s+", " ", s.strip())

def parse(data, as_of):
    root = ET.fromstring(data)
    blocks = []
    articles = {}
    additional = []
    transitional = []
    preamble = []
    derogatory = []
    final = []
    for block in root.iter():
        if tag(block) != "bloque":
            continue
        bid = block.get("id", "")
        title = block.get("titulo", "")
        kind = block.get("tipo", "")
        end = block.get("fecha_caducidad", "")
        if end and end <= as_of:
            continue
        versions = [v for v in block if tag(v) == "version"
                    and v.get("fecha_publicacion", "") <= as_of
                    and (not v.get("fecha_vigencia") or v.get("fecha_vigencia") <= as_of)]
        if not versions:
            continue
        v = max(versions, key=lambda x: (x.get("fecha_publicacion", ""), x.get("fecha_vigencia", "")))
        paragraphs = []
        # Preserve text; editorial notes and headings are separate from law wording.
        for child in v:
            if tag(child) not in ("p", "h2", "h3", "h4", "h5", "blockquote", "div", "ul", "ol", "table"):
                continue
            cls = child.get("class", "").lower()
            if "nota" in cls or "bloque" in cls and "nota" in cls:
                continue
            txt = key("".join(child.itertext()))
            if txt:
                paragraphs.append(txt)
        if not paragraphs:
            continue
        record = {"id": bid, "title": title, "kind": kind, "publication": v.get("fecha_publicacion", ""), "paragraphs": paragraphs}
        match = re.fullmatch(r"a(\d+)", bid)
        if match:
            n = int(match.group(1))
            if n in articles:
                raise ValueError(f"Duplicate article {n}")
            articles[n] = record
        else:
            title_norm = title.casefold()
            if bid == "pr" or "preámbulo" in title_norm or ("deseando establecer la justicia" in " ".join(paragraphs).casefold() and "soberanía" in " ".join(paragraphs).casefold()):
                preamble.append(record)
            elif "adicional" in title_norm and kind != "titulo":
                additional.append(record)
            elif "transitoria" in title_norm and kind != "titulo":
                transitional.append(record)
            elif "derogatoria" in title_norm and kind != "titulo":
                derogatory.append(record)
            elif "disposición final" in title_norm and kind != "titulo":
                final.append(record)
        blocks.append(record)
    if set(articles) != set(range(1, 170)):
        raise ValueError(f"Missing/unexpected articles: {sorted(set(range(1,170)) - set(articles))}")
    # Dispositions may be returned as grouped blocks; fail rather than assume coverage.
    if not preamble or len(additional) != 4 or len(transitional) != 9 or len(derogatory) != 1 or len(final) != 1:
        print("Non-article blocks:", [(b["id"], b["title"], b["kind"], b["paragraphs"][0][:85]) for b in blocks if not re.fullmatch(r"a\d+", b["id"])])
        raise ValueError(f"Unexpected preamble/disposition structure: {len(preamble)}, {len(additional)}, {len(transitional)}, {len(derogatory)}, {len(final)}")
    if articles[69]["publication"] < "20260520" and as_of >= "20260520":
        raise ValueError("Article 69 does not include 2026 reform")
    return {"law":LAW, "source":SOURCE, "api":URL, "asOf":as_of, "sha256":hashlib.sha256(data).hexdigest(),
            "articles":{str(n):articles[n] for n in range(1,170)},
            "preamble":preamble, "additional":additional, "transitional":transitional, "derogatory":derogatory, "final":final}

def main():
    as_of = datetime.date.today().strftime("%Y%m%d")
    req = urllib.request.Request(URL, headers={"Accept":"application/xml", "User-Agent":"OpositorPro/1.0 legal reference"})
    with urllib.request.urlopen(req, timeout=60) as response:
        data = response.read(10_000_001)
    if len(data) > 10_000_000:
        raise ValueError("Unexpected response size")
    corpus = parse(data, as_of)
    tmp = OUTPUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(corpus, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    tmp.replace(OUTPUT)
    print("Validated 169 articles plus preamble and 15 provisions. Compare with BOE before release.")

if __name__ == "__main__":
    main()
