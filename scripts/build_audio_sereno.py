"""Render approved Professor Sereno profile, isolated from production."""
import hashlib
import json
import os
from pathlib import Path
import random
import re
import subprocess
import sys
import tempfile

import numpy as np
import torch
import torchaudio

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("AUDIO_OUTPUT", ROOT / "audio-sereno-output"))
OUT.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(Path(os.environ["CHATTERBOX_SOURCE"]) / "chatterbox" / "src"))
from chatterbox.tts import ChatterboxTTS

def data(name):
    src = (ROOT / "app.js").read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(src.split("const " + name + "=", 1)[1])[0]

def pronounce(t):
    for pattern, replacement in [(r"\barts?\.", "artículos"), (r"\bCE\b", "Constitución Española"),
         (r"\bCP\b", "Código Penal"), (r"\bLO\b", "Ley Orgánica"), (r"\bRDL\b", "Real Decreto Legislativo"),
         (r"\bRD\b", "Real Decreto"), (r"\bBOE\b", "Boletín Oficial del Estado"),
         (r"\bBOAM\b", "Boletín Oficial del Ayuntamiento de Madrid"), (r"\bBOCM\b", "Boletín Oficial de la Comunidad de Madrid")]:
        t = re.sub(pattern, replacement, t)
    return re.sub(r"(\d+)/(\d{4})", r"\1 de \2", t).replace("–", " a ").replace("|", ". ")

def chunks(text, limit=180):
    # Split at sentence/clause boundaries where possible; preserve every word.
    words = text.split()
    out, current = [], []
    for word in words:
        if current and len(" ".join(current + [word])) > limit:
            out.append(" ".join(current)); current = []
        current.append(word)
        if len(" ".join(current)) >= 65 and word.endswith((".", "?", "!", ";", ":")):
            out.append(" ".join(current)); current = []
    if current: out.append(" ".join(current))
    assert " ".join(out).split() == words
    return out

def ffmpeg(*args):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",*map(str,args)],check=True)

def main():
    titles, lessons, cards = (data(n) for n in ("syllabusGuide","didacticLessons","didacticFlashcards"))
    assert len(titles) == len(lessons) == len(cards) == 40
    shard = int(os.environ.get("AUDIO_SHARD", "0"))
    assert 0 <= shard < 8
    device = "cuda" if torch.cuda.is_available() else "cpu"
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    # Exactly the successful pilot's loader and conditioning.
    model = ChatterboxTTS.from_pretrained(device)
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        temp = Path(temp)
        reference = None
        if getattr(model,"conds",None) is None:
            reference = temp / "reference.wav"
            ffmpeg("-ss","8","-i",ROOT/"audio/neural-v1/tema-01.mp3","-t","10","-ac","1","-ar","24000",reference)
        for i in range(shard*5,shard*5+5):
            concepts, question, answer, mistake, refs = lessons[i]
            sections = [f"Opositor Pro. Audio Academia. Tema {i+1}. {titles[i]}.",*concepts,
                "Caso práctico. "+question, "Respuesta razonada. "+answer,"Error frecuente. "+mistake,
                "Recuperación activa."]
            for q,a in cards[i]: sections.extend([q,a])
            sections.extend(["Referencias de estudio. "+refs,"Fin del tema."])
            spoken = [pronounce(x) for x in sections]
            segments=[]
            for j,section in enumerate(spoken):
                for k,part in enumerate(chunks(section)):
                    random.seed(417);np.random.seed(417);torch.manual_seed(417)
                    if device=="cuda": torch.cuda.manual_seed_all(417)
                    kwargs=dict(language_id="es",exaggeration=0.45,cfg_weight=0.50,temperature=0.65)
                    if reference is not None: kwargs["audio_prompt_path"]=str(reference)
                    with torch.inference_mode(): wav=model.generate(part,**kwargs)
                    wav=wav.detach().cpu().reshape(1,-1)
                    secs=wav.shape[-1]/model.sr
                    if not torch.isfinite(wav).all() or not (0.25<secs<60) or wav.abs().max().item()<0.0001:
                        raise ValueError(f"Invalid speech {i+1}/{j}/{k}: {secs}s")
                    segments.append(wav)
                    segments.append(torch.zeros((1,int(model.sr*0.22))))
                # Pedagogical pause before a flashcard answer or case solution.
                pause=2.5 if j==4 or (j>=8 and j<8+2*len(cards[i]) and (j-8)%2==0) else .45
                segments.append(torch.zeros((1,int(model.sr*pause))))
            wavfile=temp/"lesson.wav"
            torchaudio.save(str(wavfile),torch.cat(segments,dim=1),model.sr)
            target=OUT/f"tema-{i+1:02}.mp3"
            ffmpeg("-i",wavfile,"-af","loudnorm=I=-19:TP=-2:LRA=8","-ac","1","-ar","24000","-c:a","libmp3lame","-b:a","64k",target)
            subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
            duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(target)],text=True))
            assert 25<duration<600 and target.stat().st_size>10000
            rows.append(dict(topic=i+1,title=titles[i],file=target.name,seconds=round(duration,2),bytes=target.stat().st_size,
              sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
              script_sha256=hashlib.sha256("\n".join(spoken).encode()).hexdigest(),
              profile="A-profesor-sereno",engine="Chatterbox",source_revision="f7991c03de6130583b1f103477d139de96329994",
              exaggeration=.45,cfg_weight=.50,temperature=.65,seed=417))
            print(f"Rendered topic {i+1}: {duration:.1f}s",flush=True)
    (OUT/f"manifest-{shard}.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

if __name__=="__main__": main()
