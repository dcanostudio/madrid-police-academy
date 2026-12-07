#!/usr/bin/env python3
"""Download reviewed photographic assets, resize and remove EXIF metadata."""
import io, urllib.request, urllib.parse, json, hashlib
from pathlib import Path
from PIL import Image, ImageOps
root=Path(__file__).resolve().parents[1]
items=[
("police-promotion.webp","https://upload.wikimedia.org/wikipedia/commons/f/f6/Nueva_promoci%C3%B3n_de_polic%C3%ADas_municipales_%2802%29.jpg","Nueva promoción de policías municipales (02).jpg","Diario de Madrid","https://creativecommons.org/licenses/by/4.0/","https://commons.wikimedia.org/wiki/File:Nueva_promoci%C3%B3n_de_polic%C3%ADas_municipales_(02).jpg"),
("athletics.webp","https://upload.wikimedia.org/wikipedia/commons/7/7f/Athletics_track.jpg","Athletics track.jpg","Elaron","https://creativecommons.org/licenses/by/2.0/","https://commons.wikimedia.org/wiki/File:Athletics_track.jpg")]

def commons(name,title,author,license_url,thumb=False):
    key=title.replace(" ","_")
    encoded=urllib.parse.quote(key,safe="")
    h=hashlib.md5(key.encode("utf-8")).hexdigest()
    prefix="https://upload.wikimedia.org/wikipedia/commons/"
    url=(prefix+"thumb/"+h[0]+"/"+h[:2]+"/"+encoded+"/960px-"+encoded) if thumb else (prefix+h[0]+"/"+h[:2]+"/"+encoded)
    return (name,url,title,author,license_url,"https://commons.wikimedia.org/wiki/File:"+encoded)
items.extend(commons(*x) for x in [["police-traffic.webp","Power outages in Madrid - 2025-04-28 11.jpg","Javier Perez Montes","https://creativecommons.org/licenses/by-sa/4.0/",True],["police-vehicle.webp","Toyota Land Cruiser - Policia Municipal - Calle de Marcelo Usera - Madrid 01.jpg","Javier Perez Montes","https://creativecommons.org/licenses/by-sa/4.0/",True],["police-uniform.webp","Nuevos uniformes para Policía Municipal (02).jpg","Diario de Madrid","https://creativecommons.org/licenses/by/4.0/",False],["exam.webp","Examen tipo test.jpg","Spinning Pulsar","https://creativecommons.org/licenses/by-sa/4.0/",False],["logic.webp","Rubik's cubing.jpg","Radhika41","https://creativecommons.org/licenses/by-sa/4.0/",False]])
items.extend([
("study.webp","https://images.pexels.com/photos/9572709/pexels-photo-9572709.jpeg?auto=compress&dpr=1&h=750&w=1260","Stacks of Books Beside a Man Typing on Laptop","Tima Miroshnichenko","https://www.pexels.com/license/","https://www.pexels.com/photo/stacks-of-books-beside-a-man-typing-on-laptop-9572709/"),
("runner.webp","https://images.pexels.com/photos/8820689/pexels-photo-8820689.jpeg?auto=compress&dpr=1&h=750&w=1260","Runner at Start at Stadium","Andrius Šimkus","https://www.pexels.com/license/","https://www.pexels.com/photo/runner-at-start-at-stadium-8820689/")
])

out=root/"media";out.mkdir(exist_ok=True)
results=[]
for name,url,title,author,license_url,source in items:
    # Already validated local files are preserved byte-for-byte, with their original attribution.
    if (out/name).is_file() and (out/"credits.json").is_file():
        prior=next((x for x in json.loads((out/"credits.json").read_text(encoding="utf-8")) if x["file"]==name),None)
        if prior:
            payload=(out/name).read_bytes()
            if hashlib.sha256(payload).hexdigest()==prior["sha256"]:
                results.append((name,payload,prior))
                continue
    req=urllib.request.Request(url,headers={"User-Agent":"OpositorPro/1.0 (https://github.com/dcanostudio/madrid-police-academy; educational photo reuse)"})
    with urllib.request.urlopen(req,timeout=35) as response:
        data=response.read(5_000_001)
    if len(data)>5_000_000: raise ValueError("Too large")
    im=Image.open(io.BytesIO(data))
    im.load()
    im=ImageOps.exif_transpose(im).convert("RGB")
    im.thumbnail((1200,850) if name=="police-promotion.webp" else (850,650))
    buf=io.BytesIO();im.save(buf,"WEBP",quality=80,method=6)
    payload=buf.getvalue()
    if not payload or len(payload)>400000: raise ValueError("Asset size")
    results.append((name,payload,{"file":name,"title":title,"author":author,"license":license_url,"source":source,"modifications":"Redimensionado, conversión WebP y eliminación de EXIF; recorte visual CSS.","sha256":hashlib.sha256(payload).hexdigest(),"bytes":len(payload),"width":im.width,"height":im.height}))
for name,payload,meta in results:
    (out/name).write_bytes(payload)
    print(meta,flush=True)
(out/"credits.json").write_text(json.dumps([m for _,_,m in results],ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
