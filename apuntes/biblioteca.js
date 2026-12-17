/* Opositor Pro — apuntes locales. PDF.js 4.10.38, Apache-2.0, ver LICENSE. */
(() => {
'use strict';
const css=document.createElement('style');
css.textContent=`
.opLib,.opReader{font:normal 15px/1.45 system-ui;color:#102f49;letter-spacing:normal;text-align:left;overflow-wrap:anywhere;box-sizing:border-box}
.opLib{background:#f4f8fc!important;padding:14px!important;border-radius:16px}
.opLib *, .opReader *{box-sizing:border-box}
:is(.opLib,.opReader) .opRow{display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin:8px 0}
:is(.opLib,.opReader) :is(button,a,input,textarea,select){display:inline-block;width:auto;min-width:0;max-width:100%;margin:0;padding:9px 11px;min-height:42px;border:1px solid #aac2d5;border-radius:10px;background:white;color:#133b5e;box-shadow:none;text-decoration:none;letter-spacing:normal;font:600 14px/1.35 system-ui;text-transform:none;cursor:pointer}
:is(.opLib,.opReader) :is(input,textarea){font-size:16px;font-weight:400;cursor:text;width:100%}
:is(.opLib,.opReader) :is(.opMain,button[aria-pressed=true]){background:#084c80;color:white;border-color:#084c80}
:is(.opLib,.opReader) button:disabled{opacity:.55;cursor:default}
:is(.opLib,.opReader) :focus-visible{outline:3px solid #d27b00;outline-offset:2px}
.opLib .opItem{background:white;border:1px solid #ccdae8;padding:12px;border-radius:13px;margin:10px 0}
.opLib .opHint,.opReader .opHint{font-size:13px;color:#425e74;line-height:1.55}
.opLib progress{width:100%;height:7px;accent-color:#077673}
.opLib details{margin:12px 0 0;padding:8px 0;border-top:1px solid #cad7e2}
.opLib summary{cursor:pointer;font-weight:650}
dialog.opReader{background:#eef4f9;border:0;border-radius:15px;width:min(1050px,100%);height:96dvh;max-height:100%;max-width:100%;padding:0;margin:auto;overscroll-behavior:contain}
.opReader::backdrop{background:#021729cf}
.opReader[open]{display:flex;flex-direction:column}
.opReader header.opTop{position:static;display:flex;align-items:center;justify-content:space-between;background:#0b3253;color:white;padding:8px 12px;gap:8px;min-height:0;height:auto;flex:none}
.opReader header strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.opReader .opTools{padding:0 10px;overflow:auto;max-height:43dvh;flex:none}
.opReader .opPage{width:64px;min-height:40px;padding:7px}
.opReader .opPaper{overflow:auto;flex:1;background:#bacad6;padding:6px;overscroll-behavior:contain}
.opReader canvas{display:block;margin:auto;background:white;max-width:none;box-shadow:0 1px 5px #06182833}
.opReader .opDraw{cursor:crosshair;touch-action:none}
.opReader .opBottom{padding:6px 12px calc(7px + env(safe-area-inset-bottom));max-height:31dvh;overflow:auto}
.opReader textarea{min-height:72px;resize:vertical}
@media(max-width:600px){dialog.opReader{height:100dvh;border-radius:0;padding-top:env(safe-area-inset-top)}.opReader button{padding:8px}.opReader .opRow{gap:5px}}
`;
css.textContent+='op-study-notes{display:block;margin:12px 0}op-study-notes details{padding:10px 12px;border:1px solid #829bb1;border-radius:12px}op-study-notes summary{cursor:pointer;font-weight:700}op-study-notes textarea{display:block;box-sizing:border-box;width:100%;margin:8px 0;background:white;color:#113252;border:1px solid #6989a3;border-radius:9px;padding:10px;font:16px/1.5 system-ui}op-study-notes .opHint{font:14px/1.4 system-ui;margin:6px 0}op-study-notes button{background:#084c80;color:white;padding:10px;border-radius:8px}';
document.head.append(css);
const el=(tag,label)=>{const x=document.createElement(tag);if(label!=null)x.textContent=label;return x};
const btn=(label,fn)=>{const x=el('button',label);x.type='button';x.onclick=fn;return x};
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
let connection;
function database(){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const req=indexedDB.open('opositor-pmm-apuntes',1);
  req.onupgradeneeded=()=>{for(const t of ['books','pdf'])req.result.createObjectStore(t)};
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
 return connection;
}
async function read(table,id){
 const db=await database();
 return new Promise((ok,fail)=>{
  const store=db.transaction(table).objectStore(table);
  const req=id?store.get(id):store.getAll();
  req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
 });
}
async function write(rows){
 const db=await database();
 return new Promise((ok,fail)=>{
  const tx=db.transaction(['books','pdf'],'readwrite');
  tx.oncomplete=()=>ok();tx.onabort=()=>fail(tx.error);
  for(const [b,file] of rows){
   if(file===null){for(const key of ['books','pdf'])tx.objectStore(key).delete(b.id)}
   else{
    tx.objectStore('books').put(b,b.id);
    if(file)tx.objectStore('pdf').put(file,b.id);
   }
  }
 });
}
async function load(file){
 const lib=await import('./pdf.min.mjs');
 lib.GlobalWorkerOptions.workerSrc=new URL('apuntes/pdf.worker.min.mjs',location.href).href;
 return lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true,enableXfa:false}).promise;
}
async function identify(file){
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
async function inspect(file,id,name){
 const doc=await load(file);
 const pages=doc.numPages;
 await doc.destroy();
 const topic=Number(name.match(/(?:tema[ _.-]*|^)(\d{1,3})(?!\d)/i)?.[1])||null;
 return {id,name,topic,pages,page:1,notes:{},marks:{},pins:[],fav:false};
}
window.mountApuntes=root=>{
 root.className='opLib';
 root.innerHTML=`
 <div class="opRow"><button class="opMain" type="button" data-import>Importar PDF</button><input type="file" accept=".pdf,application/pdf" multiple style="display:none" aria-label="Elegir PDF">
 <a target="_blank" rel="noopener noreferrer" href="https://pmm.aulavirtual.spartancops.es/course/section.php?id=101#module-133">Acceder al aula virtual ↗</a></div>
 <div class="opHint">Los PDF y las notas se guardan en este navegador. Si borras sus datos, los perderás.</div>
 <div data-filters hidden>
 <input type="search" placeholder="Buscar por título, tema o nota" aria-label="Buscar apuntes">
 <div class="opRow"><button type="button" data-fav aria-pressed="false">★ Favoritos</button><span class="opHint" data-count></span></div>
 </div><div role="status"></div><div data-books></div>
`;
 const $=q=>root.querySelector(q),list=$('[data-books]'),search=$('[type=search]'),status=$('[role=status]'),fav=$('[data-fav]'),files=$('[multiple]');
 let books=[],busy=false;
 function draw(){
  list.replaceChildren();
  const found=books.filter(b=>(fav.ariaPressed!=='true'||b.fav)&&norm([b.name,b.topic?'Tema '+b.topic:'',...Object.values(b.notes)].join(' ')).includes(norm(search.value.trim())));
  $('[data-count]').textContent=found.length+' de '+books.length+' documentos';
  $('[data-filters]').hidden=!books.length;
  if(books.length&&!found.length)list.append(el('div','Sin coincidencias. Revisa la búsqueda o el filtro.'));
  for(const b of found){
   const item=el('div');item.className='opItem';
   const title=el('strong',b.name),hint=el('div',(b.topic?'Tema '+b.topic+' · ':'')+'Página '+b.page+' de '+b.pages+' · '+Object.keys(b.notes).length+' notas');
   hint.className='opHint';
   const bar=el('progress');bar.max=b.pages;bar.value=b.page;bar.setAttribute('aria-label','Página actual');
   const row=el('div');row.className='opRow';
   const open=btn(b.page===1?'Leer':'Continuar',()=>run(async()=>{await reader(b);return ''}));
   open.className='opMain';
   const star=btn(b.fav?'★':'☆',()=>run(async()=>{await write([[{...b,fav:!b.fav}]]);return ''}));
   star.setAttribute('aria-label','Favorito · '+b.name);star.ariaPressed=String(b.fav);
   const del=btn('Eliminar',()=>{if(confirm('¿Eliminar «'+b.name+'» y todas sus anotaciones de este navegador?'))run(async()=>{await write([[b,null]]);return 'Documento eliminado.'})});
   row.append(open,star,del);item.append(title,hint,bar,row);list.append(item);
  }
 }
 async function refresh(){
  books=(await read('books')).sort((a,b)=>(a.topic??Infinity)-(b.topic??Infinity)||a.name.localeCompare(b.name,'es',{numeric:true}));draw();
 }
 async function run(task){
  if(busy)return;busy=true;status.textContent='Procesando…';
  try{status.textContent=await task();await refresh()}
  catch(e){status.textContent=e.name==='QuotaExceededError'?'Espacio insuficiente. Libera espacio y vuelve a intentarlo.':'No se pudo completar la operación. Revisa el almacenamiento y el PDF.'}
  finally{busy=false}
 }
 search.oninput=draw;fav.onclick=()=>{fav.ariaPressed=String(fav.ariaPressed!=='true');draw()};
 $('[data-import]').onclick=()=>files.click();
 files.onchange=()=>{
  const batch=[...files.files];files.value='';
  run(async()=>{
   let ok=0,dup=0;const bad=[];
   for(const f of batch){
    status.textContent='Importando '+f.name;
    try{
     if(!/\.pdf$/i.test(f.name)||!(await f.slice(0,1024).text()).includes('%PDF-'))throw Error();
     const id=await identify(f);
     if(await read('books',id)){dup++;continue}
     const b=await inspect(f,id,f.name.replace(/\.pdf$/i,''));
     await write([[b,f]]);ok++;
    }catch(e){if(e.name==='QuotaExceededError'){await refresh();throw e}bad.push(f.name)}
   }
   search.value='';fav.ariaPressed='false';
   return ok+' importados · '+dup+' duplicados'+(bad.length?' · No se pudieron abrir: '+bad.join(', '):'');
  });
 };
 refresh().catch(()=>status.textContent='Activa el almacenamiento del navegador para usar la biblioteca.');
};
let activeDictation=null;
function attachVoice(area,box){
 const hint=el('div','El dictado puede usar un servicio externo del navegador. Se guarda el texto en este dispositivo.');
 hint.className='opHint';
 const status=el('div');status.setAttribute('role','status');
 const button=btn('Dictar',()=>{
  if(activeDictation?.button===button){activeDictation.finish();return}
  activeDictation?.cancel();
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  const fallback='Escribe o usa el micrófono del teclado.';
  if(!Speech){status.textContent='Dictado web no disponible. '+fallback;area.focus();return}
  let rec;
  try{rec=new Speech()}catch{status.textContent=fallback;return}
  rec.lang='es-ES';rec.interimResults=false;rec.continuous=false;
  let received=false,error=false;
  const task={button,finish(){try{rec.stop()}catch{task.cancel()}},cancel(){
   reset();try{rec.abort()}catch{}
  }};
  function reset(){
   if(activeDictation!==task)return;
   activeDictation=null;button.textContent='Dictar';button.ariaPressed='false';
   observer.disconnect();window.removeEventListener('pagehide',task.cancel);
   box.closest('details')?.removeEventListener('toggle',hide);
   if(!error)status.textContent=received?'Dictado añadido. Revisa el texto.':'Dictado finalizado sin texto.';
  }
  function hide(){if(!box.closest('details')?.open)task.cancel()}
  const observer=new MutationObserver(()=>{if(!area.isConnected)task.cancel()});
  observer.observe(document.body,{childList:true,subtree:true});
  window.addEventListener('pagehide',task.cancel);
  box.closest('details')?.addEventListener('toggle',hide);
  activeDictation=task;
  rec.onresult=e=>{
   if(activeDictation!==task||!area.isConnected)return;
   for(let i=e.resultIndex;i<e.results.length;i++){
    const text=e.results[i][0].transcript.trim();
    if(e.results[i].isFinal&&text){
     area.value+=(area.value&&!/\s$/.test(area.value)?' ':'')+text;received=true;
     area.dispatchEvent(new Event('input',{bubbles:true}));
    }
   }
  };
  rec.onerror=e=>{
   if(activeDictation!==task)return;
   error=true;status.textContent=(e.error==='not-allowed'?'Permiso de micrófono denegado. ':'No se ha podido transcribir. ')+fallback;reset();
  };
  rec.onend=reset;
  button.textContent='Detener dictado';button.ariaPressed='true';status.textContent='Escuchando…';
  try{rec.start()}catch{error=true;status.textContent=fallback;reset()}
 });
 button.ariaPressed='false';box.append(button,hint,status);
 return ()=>{if(activeDictation?.button===button)activeDictation.cancel()};
}
class StudyNotes extends HTMLElement{
 connectedCallback(){
  if(this.childElementCount)return;
  const key='opositor-pmm:nota:'+this.dataset.key;
  const panel=el('details'),title=el('summary','Mis apuntes'),area=el('textarea'),state=el('div');
  area.rows=4;area.placeholder='Escribe aquí o pulsa Dictar';area.setAttribute('aria-label','Apuntes de esta lectura');
  state.setAttribute('role','status');state.className='opHint';
  const refresh=()=>{title.textContent=area.value.trim()?'Mis apuntes · con nota':'Mis apuntes'};
  try{area.value=localStorage.getItem(key)||'';refresh()}catch{state.textContent='Almacenamiento no disponible.'}
  area.oninput=()=>{
   refresh();
   try{
    if(area.value.trim())localStorage.setItem(key,area.value);else localStorage.removeItem(key);
    state.textContent=area.value.trim()?'Guardado en este navegador.':'Nota borrada.';
   }catch{state.textContent='No se ha guardado. Copia el texto antes de salir.'}
  };
  panel.append(title,area,state);this.append(panel);attachVoice(area,panel);
 }
}
customElements.define('op-study-notes',StudyNotes);
window.studyNoteSlot=key=>'<op-study-notes data-key="'+encodeURIComponent(key)+'"></op-study-notes>';

async function reader(b){
 const pdf=await load(await read('pdf',b.id));
 const dialog=el('dialog');dialog.className='opReader';dialog.setAttribute('aria-label','Lector de apuntes');
 dialog.innerHTML=`
 <header class="opTop"><strong></strong><button data-close>Cerrar</button></header>
 <div class="opTools">
 <div class="opRow"><button data-prev aria-label="Página anterior">‹</button><input type="number" min="1" class="opPage" aria-label="Página"><span data-total></span><button data-next aria-label="Página siguiente">›</button>
 <button data-zoom>100 %</button><button data-pin>Marcar</button></div>
 <div class="opRow"><button data-draw aria-pressed="false">Subrayar</button>
 <select aria-label="Color de subrayado"><option value="#ffd600">Amarillo</option><option value="#23d58a">Verde</option><option value="#ff71bd">Rosa</option><option value="#59bafa">Azul</option></select>
 <button data-undo>Deshacer</button></div>
 <div class="opHint" role="status"></div></div>
 <div class="opPaper"><canvas aria-label="Página del documento"></canvas></div>
 <div class="opBottom"><details><summary>Notas y marcadores</summary>
 <textarea placeholder="Nota de esta página" aria-label="Nota de esta página"></textarea>
 <div class="opRow" data-links></div></details></div>`;
 document.body.append(dialog);dialog.showModal();
 const $=q=>dialog.querySelector(q),paper=$('.opPaper'),canvas=$('canvas'),source=el('canvas'),ctx=canvas.getContext('2d'),page=$('input'),note=$('textarea'),info=$('[role=status]');
 $('strong').textContent=b.name;page.max=b.pages;$('[data-total]').textContent='/ '+b.pages;
 const stopVoice=attachVoice(note,$('.opBottom details'));
 let zoom=1,active=false,drawing=null,loading=false,failed=false,queue=Promise.resolve(),timer;
 function save(){
  const rec=structuredClone(b);
  queue=queue.then(()=>write([[rec]])).then(()=>{failed=false},()=>{failed=true;info.textContent='Error al guardar. Comprueba el espacio disponible.'});
 }
 function controls(){
  $('[data-prev]').disabled=b.page===1;$('[data-next]').disabled=b.page===b.pages;
  $('[data-pin]').ariaPressed=String(b.pins.includes(b.page));
  $('[data-pin]').textContent=b.pins.includes(b.page)?'Marcada':'Marcar';
  $('[data-undo]').disabled=!b.marks[b.page]?.length;
  const links=$('[data-links]');links.replaceChildren();
  const ids=new Set([...b.pins,...Object.keys(b.notes).map(Number),...Object.keys(b.marks).map(Number)]);
  for(const n of [...ids].sort((a,c)=>a-c))links.append(btn((b.pins.includes(n)?'★ ':'')+'Pág. '+n+(b.notes[n]?' · '+b.notes[n].slice(0,32):''),()=>show(n)));
 }
 function paint(){
  ctx.drawImage(source,0,0);ctx.save();ctx.globalAlpha=.4;ctx.globalCompositeOperation='multiply';
  for(const [x,y,w,h,color] of [...(b.marks[b.page]||[]),...(drawing?[drawing]:[])]){
   ctx.fillStyle=color;ctx.fillRect(x*canvas.width,y*canvas.height,w*canvas.width,h*canvas.height);
  }
  ctx.restore();
 }
 function mode(){
  canvas.classList.toggle('opDraw',active);$('[data-draw]').ariaPressed=String(active);
  info.textContent=active?'Arrastra sobre el texto. Pulsa Subrayar de nuevo para desplazarte.':'';
 }
 async function show(n){
  if(loading||!dialog.open||!Number.isInteger(n)||n<1||n>b.pages){page.value=b.page;return}
  if(n!==b.page)stopVoice();
  loading=true;drawing=null;info.textContent='Cargando página…';
  try{
   const p=await pdf.getPage(n),base=p.getViewport({scale:1});
   const width=Math.max(200,paper.clientWidth-12)*zoom;
   const scale=Math.min(width/base.width*Math.min(devicePixelRatio,2),4096/Math.max(base.width,base.height));
   const view=p.getViewport({scale});source.width=view.width;source.height=view.height;
   await p.render({canvasContext:source.getContext('2d'),viewport:view}).promise;
   if(!dialog.open)return;
   canvas.width=source.width;canvas.height=source.height;canvas.style.width=width+'px';
   page.value=b.page=n;note.value=b.notes[n]||'';paper.scrollTo(0,0);
   controls();paint();mode();save();
  }catch{info.textContent='No se pudo mostrar esta página.'}
  finally{loading=false}
 }
 page.onchange=()=>show(Number(page.value));page.onkeydown=e=>{if(e.key==='Enter')page.blur()};
 $('[data-prev]').onclick=()=>show(b.page-1);$('[data-next]').onclick=()=>show(b.page+1);
 $('[data-zoom]').onclick=e=>{if(!loading){zoom=zoom===2?1:zoom+.5;e.target.textContent=(zoom*100)+' %';show(b.page)}};
 $('[data-pin]').onclick=()=>{b.pins=b.pins.includes(b.page)?b.pins.filter(n=>n!==b.page):[...b.pins,b.page];controls();save()};
 note.oninput=()=>{if(note.value.trim())b.notes[b.page]=note.value;else delete b.notes[b.page];controls();save()};
 $('[data-draw]').onclick=()=>{active=!active;mode()};
 function point(e){
  const r=canvas.getBoundingClientRect(),clip=x=>Math.max(0,Math.min(1,x));
  return [clip((e.clientX-r.left)/r.width),clip((e.clientY-r.top)/r.height)];
 }
 canvas.onpointerdown=e=>{
  if(!active||loading||!e.isPrimary||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);drawing=[...point(e),0,0,$('select').value];
 };
 canvas.onpointermove=e=>{
  if(!drawing||!e.isPrimary)return;
  const [x,y]=point(e);drawing[2]=x-drawing[0];drawing[3]=y-drawing[1];paint();
 };
 canvas.onpointerup=e=>{
  if(!drawing||!e.isPrimary)return;
  if(Math.abs(drawing[2])>.004){
   if(Math.abs(drawing[3])<.008)drawing[3]=.012;
   (b.marks[b.page]??=[]).push(drawing);save();
  }
  drawing=null;paint();controls();
 };
 canvas.onpointercancel=()=>{drawing=null;paint()};
 $('[data-undo]').onclick=()=>{const a=b.marks[b.page];if(a){a.pop();if(!a.length)delete b.marks[b.page];controls();paint();save()}};
 const resize=()=>{clearTimeout(timer);timer=setTimeout(()=>show(b.page),250)};
 window.addEventListener('resize',resize);
 await new Promise(resolve=>{
  async function close(){
   stopVoice();await queue;
   if(failed&&!confirm('Hay cambios sin guardar. ¿Salir igualmente?'))return;
   window.removeEventListener('resize',resize);clearTimeout(timer);dialog.close();dialog.remove();resolve();
  }
  $('[data-close]').onclick=close;dialog.oncancel=e=>{e.preventDefault();close()};
  show(b.page);
 });
 await pdf.destroy();
}
})();
