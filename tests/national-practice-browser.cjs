'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'op-nacional-qa-')),file=path.join(tmp,'national-qa.html');
(async()=>{
 try{
 execFileSync(process.execPath,[path.join(root,'scripts/build-national-practice-qa.cjs'),file],{stdio:'inherit'});
 const html=fs.readFileSync(file,'utf8');
 assert.ok(!html.includes('rel="manifest"'));assert.ok(!html.includes('navigator.serviceWorker'));assert.ok(!html.includes('localStorage.'));
 for(const [browserType,viewport] of [[chromium,{width:412,height:915}],[webkit,{width:390,height:844}]]){
  const browser=await browserType.launch({headless:true});
  try{
   const page=await browser.newPage({viewport,hasTouch:true,isMobile:true});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto(pathToFileURL(file).href);
   await page.getByRole('button',{name:'Practicar por tema · 45 temas'}).click();
   assert.equal(await page.locator('#m button.option').count(),45);
   await page.locator('#m button.option').nth(1).click();
   assert.equal(await page.evaluate(()=>focusRun.ids.length),20);
   for(let i=0;i<20;i++){
    const answer=await page.evaluate(()=>questions[focusRun.ids[focusRun.at]][2]);
    await page.locator('#m button.option').nth(answer).click();
    assert.match(await page.locator('#focus-feedback').innerText(),/Correcto/);
    assert.equal(await page.locator('#m .answer-correct').count(),1);
    await page.getByRole('button',{name:'Continuar',exact:true}).click();
   }
   assert.match(await page.locator('#m').innerText(),/20 de 20 aciertos/);
   assert.equal(await page.evaluate(()=>Object.values(s.questionHistory).reduce((a,x)=>a+x.attempts,0)),20);
   await page.getByRole('button',{name:'Volver',exact:true}).click();
   await page.getByRole('button',{name:/Repaso adaptativo/}).click();
   assert.ok(await page.evaluate(()=>focusRun.ids.every(i=>!s.questionHistory[i])));
   await page.getByRole('button',{name:'Psicotécnicos',exact:true}).click();
   assert.equal(await page.locator('#psy-mode option').count(),41);
   const report=await page.evaluate(()=>{
    const dimensions=psychDimensions.flatMap(d=>d.ids);
    if(dimensions.length!==40||new Set(dimensions).size!==40||psychModes.length!==40)throw Error('Psychometric type coverage');
    let generated=0,visual=0;
    for(let i=0;i<40;i++)for(let n=0;n<10;n++){
     const x=psychExtended(i);
     if(x.type!==i||x.choices.length!==4||new Set(x.choices).size!==4||!x.choices.includes(x.sol)||!x.why)throw Error('Invalid item type '+i);
     if(x.display!==undefined&&safePsychMarkup(x.display)===null)throw Error('Invalid visual display '+i);
     if(x.visualChoices){visual++;if(x.visualChoices.length!==4||x.visualChoices.some(v=>safePsychMarkup(v)===null))throw Error('Invalid visual choice '+i)}
     generated++;
    }
    if(safePsychMarkup('<img src=x onerror=alert(1)>')!==null)throw Error('Unsafe graphic accepted');
    const items=buildPsychExamItems();if(!items||items.length!==85||new Set(items.map(psychItemKey)).size!==85)throw Error('Invalid generic mixed set');
    const answers=Object.fromEntries(items.slice(0,80).map((x,i)=>[i,x.choices.indexOf(x.sol)]));
    const result=psychExamResult({items,answers});
    if(result.good!==80||result.bad!==0||result.blank!==0||result.points!==240)throw Error('Generic scoring mismatch');
    return {generated,visual,dimensions:psychDimensions.length};
   });
   assert.equal(report.generated,400);assert.equal(report.dimensions,5);assert.ok(report.visual>0);
   await page.locator('#psy-mode').selectOption('15');
   await page.getByRole('button',{name:'Nuevo ejercicio',exact:true}).click();
   assert.equal(await page.locator('#psy .psych-visual-grid .psych-cell').count(),9);
   assert.equal(await page.locator('#psy button.option svg').count(),4);
   const answer=await page.evaluate(()=>psychCurrent.choices.indexOf(psychCurrent.sol));
   await page.locator('#psy button.option').nth(answer).click();
   assert.match(await page.locator('#pf').innerText(),/Correcto/);
   assert.equal(await page.locator('#psy .answer-correct').count(),1);
   await page.evaluate(i=>checkPsy(i),answer);
   assert.equal(await page.evaluate(()=>s.psyHistory.length),1);
   await page.locator('#psy-mode').selectOption('31');
   await page.getByRole('button',{name:'Nuevo ejercicio',exact:true}).click();
   assert.equal(await page.locator('#psy button.option svg').count(),4);
   const wrong=await page.evaluate(()=>(psychCurrent.choices.indexOf(psychCurrent.sol)+1)%4);
   await page.locator('#psy button.option').nth(wrong).click();
   assert.match(await page.locator('#pf').innerText(),/Respuesta correcta/);
   assert.equal(await page.evaluate(()=>s.psyHistory.length),2);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Psychometric horizontal overflow');
   console.log(browserType.name()+': 400 generated items across 40 types, visual matrices, answer correction, generic mixed-set integrity');
   await page.getByRole('button',{name:'Planificador',exact:true}).click();
   await page.locator('#study-minutes').fill('90');
   await page.getByRole('button',{name:'Guardar y generar plan'}).click();
   assert.deepEqual(await page.evaluate(()=>s.studySettings),{minutes:90,exam:''});
   assert.deepEqual(await page.evaluate(()=>scheduleFor(s.studySettings)),{days:null,review:31,study:32,test:27});
   assert.equal(await page.locator('#study-schedule input[type=checkbox]').count(),7);
   await page.locator('#study-schedule input[type=checkbox]').first().check();
   assert.equal(await page.evaluate(()=>Object.values(s.studyDays).filter(Boolean).length),1);
   await page.locator('#study-minutes').fill('10');
   await page.getByRole('button',{name:'Guardar y generar plan'}).click();
   assert.match(await page.locator('#study-schedule').innerText(),/15 y 240/);
   assert.equal(await page.evaluate(()=>s.studySettings.minutes),90);
   await page.getByRole('button',{name:'Estadísticas',exact:true}).click();
   const snapshot=await page.evaluate(()=>statsSnapshot());
   assert.equal(snapshot.total,20);assert.equal(snapshot.good,20);assert.equal(snapshot.tried,20);assert.equal(snapshot.unseen,1369);assert.equal(snapshot.psy.length,2);
   assert.equal(await page.locator('.stats-pie-card').count(),4);
   assert.equal(await page.locator('.stats-wide').last().locator('.stats-bar-row').count(),45);
   await page.getByRole('button',{name:'Tu música',exact:true}).click();
   const defaults=await page.locator('a.music-link').count();
   assert.ok(defaults>0);
   await page.getByRole('button',{name:'Configurar listas de Spotify'}).click();
   await page.locator('#music-name').fill('QA National');
   await page.locator('#music-url').fill('https://example.com/playlist/0123456789012345678901');
   await page.getByRole('button',{name:'Añadir lista',exact:true}).click();
   assert.match(await page.locator('#music-feedback').innerText(),/enlace válido/);
   await page.locator('#music-url').fill('spotify:playlist:0123456789012345678901');
   await page.getByRole('button',{name:'Añadir lista',exact:true}).click();
   assert.equal(await page.locator('a.music-link').count(),defaults+1);
   assert.equal(await page.evaluate(()=>s.musicPlaylists.at(-1)[2]),'https://open.spotify.com/playlist/0123456789012345678901');
   await page.getByRole('button',{name:'Editar QA National'}).click();
   await page.locator('#music-name').fill('QA Edited');
   await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();
   assert.equal(await page.evaluate(()=>s.musicPlaylists.at(-1)[0]),'QA Edited');
   await page.getByRole('button',{name:'Subir QA Edited'}).click();
   assert.equal(await page.evaluate(()=>s.musicPlaylists.at(-2)[0]),'QA Edited');
   page.once('dialog',d=>d.accept());
   await page.getByRole('button',{name:'Eliminar QA Edited'}).click();
   assert.equal(await page.locator('a.music-link').count(),defaults);
   await page.getByRole('button',{name:'Cerrar configuración'}).click();
   assert.equal(await page.locator('#music-settings').isHidden(),true);
   console.log(browserType.name()+': original planner, adapted stats and Spotify list CRUD verified');
   assert.deepEqual(errors,[]);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow');
   console.log(browserType.name()+': original practice engine and UI complete 20-question session + adaptive review');
  }finally{await browser.close()}
 }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
