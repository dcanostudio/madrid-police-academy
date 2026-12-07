"""Render the 40 lesson summaries using Piper neural Spanish speech."""
import json, pathlib, re, subprocess, tempfile, os, sys
root=pathlib.Path(__file__).resolve().parents[1]
src=(root/'app.js').read_text(encoding='utf-8')
def data(name):
    return json.JSONDecoder().raw_decode(src.split('const '+name+'=',1)[1])[0]
titles, lessons, cards=(data(n) for n in ('syllabusGuide','didacticLessons','didacticFlashcards'))
assert len(titles)==len(lessons)==len(cards)==40
out=root/'audio'/'neural-v1';out.mkdir(parents=True,exist_ok=True)
model=pathlib.Path(os.environ['PIPER_MODEL']).resolve()
assert model.is_file() and pathlib.Path(str(model)+'.json').is_file()
manifest=[]
def pronounce(text):
    text=re.sub(r'\barts?\.', 'artículos',text,flags=re.I)
    text=re.sub(r'\bCE\b','Constitución Española',text)
    text=re.sub(r'\bCP\b','Código Penal',text)
    text=re.sub(r'\bLO\b','Ley Orgánica',text)
    text=re.sub(r'\bRDL\b','Real Decreto Legislativo',text)
    text=re.sub(r'\bRD\b','Real Decreto',text)
    text=re.sub(r'\bBOE\b','Boletín Oficial del Estado',text)
    text=re.sub(r'\bBOAM\b','Boletín Oficial del Ayuntamiento de Madrid',text)
    text=re.sub(r'\bBOCM\b','Boletín Oficial de la Comunidad de Madrid',text)
    text=re.sub(r'(\d+)/(\d{4})',r'\1 de \2',text)
    text=re.sub(r'(\d+)\.(\d+)',r'\1, apartado \2',text)
    return text.replace('–',' a ').replace('|','. ')
with tempfile.TemporaryDirectory() as tmp:
    wav=pathlib.Path(tmp)/'speech.wav'
    for i,(title,lesson,flash) in enumerate(zip(titles,lessons,cards),1):
        concepts,question,answer,mistake,refs=lesson
        text='\n\n'.join([f'Opositor Pro. Audio Academia. Tema {i}. {title}.',*concepts,'Caso práctico. '+question,'Respuesta razonada. '+answer,'Error frecuente. '+mistake,'Recuperación activa.']+[q+' ... '+a for q,a in flash]+['Referencias de estudio. '+refs,'Fin del tema.'])
        target=out/f'tema-{i:02}.mp3'
        subprocess.run([sys.executable,'-m','piper','-m',str(model),'-f',str(wav),'--sentence-silence','0.35'],input=pronounce(text).replace('\n\n','\n'),text=True,check=True)
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','loudnorm=I=-19:TP=-2:LRA=8','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','64k',str(target)],check=True)
        duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(target)],text=True))
        assert duration>20 and target.stat().st_size>10000
        manifest.append(dict(topic=i,title=title,file=target.name,seconds=round(duration),bytes=target.stat().st_size,voice='es_ES-davefx-medium',engine='Piper'))
(out/'index.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'{len(manifest)} tracks; {sum(x["seconds"] for x in manifest)} seconds')
