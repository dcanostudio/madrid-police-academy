"""Experimental ES-ES narration comparison. Does not touch production audio."""
import hashlib
import inspect
import json
import os
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import numpy as np
import torch
import torchaudio

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("AUDIO_PILOT_OUTPUT", ROOT / "audio-pilot-output"))
OUT.mkdir(parents=True, exist_ok=True)
SPACE = Path(os.environ["CHATTERBOX_SOURCE"]).resolve()
sys.path.insert(0, str(SPACE / "chatterbox" / "src"))
from chatterbox.tts import ChatterboxTTS
from huggingface_hub import HfApi, snapshot_download
MODEL_ID = 'ResembleAI/Chatterbox-Multilingual-es-es'

TEXT = (
    "Hoy vamos a estudiar una idea esencial de la Constitución Española. "
    "La soberanía nacional reside en el pueblo español. "
    "Ahora piensa: ¿quién es el titular de la soberanía? "
    "La respuesta es el pueblo español."
)
assert len(TEXT) <= 300

def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *map(str,args)], check=True)

def encode(wav, target):
    ffmpeg("-i", wav, "-af", "loudnorm=I=-19:TP=-2:LRA=8", "-ac", "1",
           "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "64k", target)
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(target), "-f", "null", "-"], check=True)
    secs = float(subprocess.check_output(["ffprobe", "-v", "error",
            "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(target)], text=True))
    assert 5 < secs < 60 and target.stat().st_size > 10000, f"Unexpected duration: {secs}"
    return dict(file=target.name, seconds=round(secs, 2), bytes=target.stat().st_size,
                sha256=hashlib.sha256(target.read_bytes()).hexdigest())

def main():
    device = "cuda" if torch.cuda.is_available() else "cpu"
    torch.set_num_threads(min(4, os.cpu_count() or 1))
    revision = HfApi().model_info(MODEL_ID).sha
    if not revision: raise RuntimeError('Model revision unavailable')
    weights = snapshot_download(repo_id=MODEL_ID, revision=revision)
    model = ChatterboxTTS.from_local(weights, device)
    signature = inspect.signature(model.generate)
    print('ES-ES model revision:', revision, 'generate signature:', signature, flush=True)
    rows = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        # Use the model's bundled conditionals if provided. Otherwise use a
        # synthetic reference from our existing Piper track, not a third-party voice.
        reference = None
        if getattr(model, "conds", None) is None:
            reference = tmp / "synthetic-reference.wav"
            ffmpeg("-ss", "8", "-i", ROOT / "audio/neural-v1/tema-01.mp3",
                   "-t", "10", "-ac", "1", "-ar", "24000", reference)
        for label, expressiveness, guidance in [
            ("A-profesor-sereno", 0.45, 0.50),
            ("B-profesor-conversacional", 0.65, 0.35),
        ]:
            random.seed(417); np.random.seed(417); torch.manual_seed(417)
            if device == "cuda": torch.cuda.manual_seed_all(417)
            kwargs = dict(exaggeration=expressiveness,
                          cfg_weight=guidance, temperature=0.65)
            if "language_id" in signature.parameters: kwargs["language_id"] = "es"
            if reference is not None: kwargs["audio_prompt_path"] = str(reference)
            with torch.inference_mode():
                wav = model.generate(TEXT, **kwargs)
            temp = tmp / (label + ".wav")
            torchaudio.save(str(temp), wav.detach().cpu().reshape(1,-1), model.sr)
            rows.append(dict(**encode(temp, OUT / (label + ".mp3")),
                             profile=label, exaggeration=expressiveness, cfg_weight=guidance,
                             temperature=0.65, seed=417))
        # Same text and loudness for the existing Piper baseline.
        baseline = tmp / "piper.wav"
        subprocess.run([os.environ["PIPER_PYTHON"], "-m", "piper", "-m",
                        os.environ["PIPER_MODEL"], "-f", str(baseline),
                        "--sentence-silence", "0.35"], input=TEXT, text=True, check=True)
        rows.append(dict(**encode(baseline, OUT / "C-piper-actual.mp3"), profile="Piper actual"))
    (OUT / "index.json").write_text(json.dumps(dict(
        text=TEXT, model=MODEL_ID, model_revision=revision,
        source_revision="f7991c03de6130583b1f103477d139de96329994",
        conditioning="synthetic Piper reference" if reference else "bundled model voice",
        device=device, files=rows, approval="pending listening review"),
        ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(json.dumps(rows, ensure_ascii=False))

if __name__ == "__main__":
    main()
