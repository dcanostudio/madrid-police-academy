"""Render the existing 40 original lesson summaries to Spanish MP3, without network TTS."""
import json, pathlib, re, subprocess, tempfile
root=pathlib.Path(__file__).resolve().parents[1]
src=(root/'app.js').read_text(encoding='utf-8')
def data(name):
    return json.JSONDecoder().raw_decode(src.split('const '+name+'=',1)[1])[0]
titles, lessons, cards=(data(n) for n in ('syllabusGuide','didacticLessons','didacticFlashcards'))
assert len(titles)==len(lessons)==len(cards)==40
out=root/'audio';out.mkdir(exist_ok=True)
manifest=[]
def pronounce(text):
    text=re.sub(r'\barts?\.', 'artículos',text,flags=re.I)
    text=re.sub(r'\bCE\b','Constitución Española',text)
    text=re.sub(r'\bCP\b','Código Penal',text)
    text=re.sub(r'\bLO\b','Ley Orgánica',text)
    text=re.sub(r'\bRDL\b','Real Decreto Legislativo',text)
    return text.replace('–',' a ').replace('|','. ')
with tempfile.TemporaryDirectory() as tmp:
    wav=pathlib.Path(tmp)/'speech.wav'
    for i,(title,lesson,flash) in enumerate(zip(titles,lessons,cards),1):
        concepts,question,answer,mistake,refs=lesson
        text='\n\n'.join([f'Opositor Pro. Audio Academia. Tema {i}. {title}.',*concepts,'Caso práctico. '+question,'Respuesta razonada. '+answer,'Error frecuente. '+mistake,'Recuperación activa.']+[q+' ... '+a for q,a in flash]+['Referencias de estudio. '+refs,'Fin del tema.'])
        target=out/f'tema-{i:02}.mp3'
        subprocess.run(['espeak-ng','-v','es','-s','155','-w',str(wav),'--stdin'],input=pronounce(text),text=True,check=True)
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','48k',str(target)],check=True)
        duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(target)],text=True))
        assert duration>20 and target.stat().st_size>10000
        manifest.append(dict(topic=i,title=title,file=target.name,seconds=round(duration),bytes=target.stat().st_size))
(out/'index.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'{len(manifest)} tracks; {sum(x["seconds"] for x in manifest)} seconds')
