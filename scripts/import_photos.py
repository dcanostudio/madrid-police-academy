#!/usr/bin/env python3
"""Download two reviewed Commons photographs, resize and remove EXIF metadata."""
import io, urllib.request, json, hashlib
from pathlib import Path
from PIL import Image, ImageOps
root=Path(__file__).resolve().parents[1]
items=[
("police-promotion.webp","https://upload.wikimedia.org/wikipedia/commons/f/f6/Nueva_promoci%C3%B3n_de_polic%C3%ADas_municipales_%2802%29.jpg","Nueva promoción de policías municipales (02).jpg","Diario de Madrid","https://creativecommons.org/licenses/by/4.0/","https://commons.wikimedia.org/wiki/File:Nueva_promoci%C3%B3n_de_polic%C3%ADas_municipales_(02).jpg"),
("athletics.webp","https://upload.wikimedia.org/wikipedia/commons/7/7f/Athletics_track.jpg","Athletics track.jpg","Elaron","https://creativecommons.org/licenses/by/2.0/","https://commons.wikimedia.org/wiki/File:Athletics_track.jpg")]
out=root/"media";out.mkdir(exist_ok=True)
results=[]
for name,url,title,author,license_url,source in items:
    req=urllib.request.Request(url,headers={"User-Agent":"OpositorPro/1.0 (https://github.com/dcanostudio/madrid-police-academy; educational photo reuse)"})
    with urllib.request.urlopen(req,timeout=35) as response:
        data=response.read(5_000_001)
    if len(data)>5_000_000: raise ValueError("Too large")
    im=Image.open(io.BytesIO(data))
    im.load()
    im=ImageOps.exif_transpose(im).convert("RGB")
    im.thumbnail((1200,850))
    buf=io.BytesIO();im.save(buf,"WEBP",quality=82,method=6)
    payload=buf.getvalue()
    if not payload or len(payload)>400000: raise ValueError("Asset size")
    results.append((name,payload,{"file":name,"title":title,"author":author,"license":license_url,"source":source,"modifications":"Redimensionado, conversión WebP y eliminación de EXIF; recorte visual CSS.","sha256":hashlib.sha256(payload).hexdigest(),"bytes":len(payload),"width":im.width,"height":im.height}))
for name,payload,meta in results:
    (out/name).write_bytes(payload)
    print(meta)
(out/"credits.json").write_text(json.dumps([m for _,_,m in results],ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
