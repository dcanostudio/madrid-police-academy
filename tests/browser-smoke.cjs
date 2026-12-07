const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, webkit } = require('playwright');
const axe = require('axe-core');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
const reports = [];
(async () => {
  for (const [name, engine] of [['chromium', chromium], ['webkit', webkit]]) {
    const browser = await engine.launch({headless:true});
    try {
      const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.goto(url);
      await page.getByText('Tu jornada de estudio', {exact:true}).waitFor();
      await page.evaluate(() => {let s=JSON.parse(localStorage.getItem('mpa-campus')||'{}');s.read=[1];s.scores=['QA anterior'];localStorage.setItem('mpa-campus',JSON.stringify(s));});
      await page.reload();
      await page.getByText('Tu jornada de estudio', {exact:true}).waitFor();
      const audit = async view => {
        await page.evaluate(axe.source);
        const result = await page.evaluate(async () => window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
        reports.push({browser:name,view,violations:result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>n.target)}))});
      };
      assert.equal(await page.locator('.premium-hero').count(),1);
      assert.equal(await page.locator('.tile .tile-image').count(),4);
      assert.equal(await page.locator('.photo-strip img').count(),4);
      const backgrounds=await page.locator('.tile-image').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundImage));
      assert.ok(backgrounds.every(x=>x.includes('.webp')));
      assert.ok(await page.locator('.photo-strip img').evaluateAll(els=>els.every(el=>!!el.alt)));
      const images = await page.evaluate(async () => {
        return await Promise.all(["police-promotion.webp","athletics.webp","police-traffic.webp","police-vehicle.webp","police-uniform.webp","exam.webp","logic.webp","study.webp","runner.webp"].map(async name => { const r=await fetch('./media/'+name); return {ok:r.ok,size:(await r.blob()).size}; }));
      });
      assert.ok(images.every(x=>x.ok&&x.size>1000&&x.size<400000));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
      await audit('Inicio');
      assert.equal(await page.locator('.gallery-action').count(),4);
      assert.equal(await page.locator('.gallery-links').count(),4);
      await page.locator('.gallery-links summary').first().click();
      assert.equal(await page.locator('.gallery-links').first().locator('a').count(),2);
      await page.getByRole('button',{name:'Estudiar tráfico y señalización',exact:true}).click();
      await page.getByRole('button',{name:'Señalización vial',exact:true}).waitFor();
      await audit('Ficha galería');
      await page.locator('nav').getByRole('button',{name:'Inicio',exact:true}).click();
      await page.getByRole('button',{name:'Conocer las funciones policiales',exact:true}).click();
      await page.getByRole('button',{name:'Funciones de Policía Local',exact:true}).waitFor();
      await page.locator('nav').getByRole('button',{name:'Inicio',exact:true}).click();
      await page.getByRole('button',{name:'Estudiar principios de actuación',exact:true}).click();
      await page.getByRole('button',{name:'Principios de actuación policial',exact:true}).waitFor();
      await page.locator('nav').getByRole('button',{name:'Inicio',exact:true}).click();
      await page.getByRole('button',{name:'Consultar baremos físicos',exact:true}).click();
      await page.getByRole('heading',{name:'Tu camino hacia la plaza',exact:true}).waitFor();
      await page.locator('#phy-group').selectOption('H');
      for(const [i,mark] of [170,9.1,5.5,2.15,24].entries()) await page.locator('#phy-'+i).fill(String(mark));
      assert.match(await page.locator('#phy-total').innerText(),/5\.00\/10/);
      await page.locator('#phy-goal-0').selectOption('9');
      assert.match(await page.locator('#phy-gap-0').innerText(),/44 s menos/);
      await page.getByRole('button',{name:'Guardar evaluación de las cinco pruebas',exact:true}).click();
      assert.equal(await page.locator('.physical-trend').count(),5);
      await page.locator('#phy-group').selectOption('M');
      for(const [i,mark] of [210,10.4,5.5,1.85,26].entries()) await page.locator('#phy-'+i).fill(String(mark));
      assert.match(await page.locator('#phy-total').innerText(),/5\.00\/10/);
      assert.match(await page.locator('#phy-weight-2').innerText(),/3 kg/);
      await page.getByRole('button',{name:'Guardar evaluación de las cinco pruebas',exact:true}).click();
      assert.equal(await page.locator('.physical-trend').count(),5);
      await page.locator('#phy-4').fill('26.1');
      assert.match(await page.locator('#phy-total').innerText(),/No supera todas/);
      await page.locator('#phy-4').fill('26.01');
      assert.match(await page.locator('#phy-total').innerText(),/Completa las cinco marcas válidas/);
      await audit('Entrenador físico');
      await page.locator('nav').getByRole('button',{name:'Perfil',exact:true}).click();
      assert.equal(await page.locator('#profile-phy-group').inputValue(),'M');
      await page.locator('#profile-phy-group').selectOption('H');
      await page.getByRole('button',{name:'Abrir entrenador físico',exact:true}).click();
      assert.equal(await page.locator('#phy-group').inputValue(),'H');
      assert.equal(await page.locator('#phy-goal-0').inputValue(),'9');
      await page.locator('nav').getByRole('button',{name:'Inicio',exact:true}).click();
      assert.equal(await page.locator('nav button').count(),6);
      assert.equal(await page.locator('.music-side-rail').count(),0);
      const checkSpotify=async()=>{
        const result=await page.evaluate(()=>{
          const nav=document.querySelector('nav'), b=nav.querySelector('.nav-spotify'),r=b.getBoundingClientRect(),n=nav.getBoundingClientRect();
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          return {width:r.width,height:r.height,inside:r.left>=n.left&&r.right<=n.right&&r.top>=n.top&&r.bottom<=n.bottom&&n.bottom<=window.innerHeight+1,touch:!!hit&&b.contains(hit),overflow:document.documentElement.scrollWidth>window.innerWidth+1};
        });
        assert.ok(result.width>=44&&result.height>=44&&result.inside&&result.touch&&!result.overflow,JSON.stringify(result));
      };
      for(const size of [{width:390,height:844},{width:320,height:568}]){
        await page.setViewportSize(size);
        for(const y of [0,500,1100,100000]){await page.evaluate(y=>window.scrollTo(0,y),y);await checkSpotify();}
      }
      await page.setViewportSize({width:390,height:844});
      await page.locator('nav').getByRole('button',{name:'Test',exact:true}).click();
      await checkSpotify();
      await page.locator('nav').getByRole('button',{name:'Tu música · Spotify',exact:true}).click();
      assert.equal(await page.locator('nav .nav-spotify.active').count(),1);
      assert.equal(await page.locator('a[href^="https://open.spotify.com/playlist/"]').count(),4);
      assert.equal(await page.locator('.indie-hero .dance-art').count(),1);
      assert.equal(await page.locator('.indie-list .spotify-icon').count(),4);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
      await audit('Tu música');
      await page.getByRole('button',{name:'Volver a Inicio',exact:true}).click();
      await page.locator('nav').getByRole('button',{name:'Perfil',exact:true}).click();
      await page.getByRole('button',{name:/Configurar tiempo/}).click();
      await page.locator('#study-minutes').fill('60');
      await page.getByRole('button',{name:/Guardar y generar plan/}).click();
      assert.match(await page.locator('#study-schedule').innerText(),/21 min de repaso/);
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('mpa-campus')).studySettings.minutes),60);
      await audit('Planificador');
      await page.locator('nav').getByRole('button',{name:'Test',exact:true}).click();
      await page.getByRole('button',{name:/Repasar Constitución y errores/}).click();
      await page.getByRole('button',{name:/Repaso constitucional/}).click();
      await page.locator('main button.option').first().click();
      assert.equal(await page.locator('main button.answer-correct').count(),1);
      assert.equal(await page.locator('main button.option[aria-disabled="true"]').count(),3);
      await page.getByRole('button',{name:'Continuar',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/2 \/ 20/);
      assert.equal(await page.locator('main button.answer-correct').count(),0);
      await audit('Práctica focalizada');
      const adaptive=await page.evaluate(()=>{let i=0;recordQuestion(i,false);let due=s.questionHistory[i].due;let pending=questionNeedsReview(s.questionHistory[i]);recordQuestion(i,true);recordQuestion(i,true);return {pending,due,cleared:!questionNeedsReview(s.questionHistory[i]),future:s.questionHistory[i].due>Date.now(),daily:s.dailyQuestions[localStudyDate()].attempts,questions:questions.length,modules:legalModules.length};});
      assert.ok(adaptive.pending&&adaptive.cleared&&adaptive.future&&adaptive.daily>=3);
      assert.equal(adaptive.questions,532);
      assert.equal(adaptive.modules,41);
      assert.equal(await page.evaluate(()=>syllabusModules.filter(x=>x.length).length),40);
      assert.equal(await page.evaluate(()=>languageDrills.length),88);
      await page.evaluate(()=>syllabusPracticePage());
      assert.equal(await page.locator('main button.option').count(),40);
      await page.locator('main button.option').nth(3).click();
      assert.ok(await page.locator('main button.option').count()===3);
      await page.locator('nav').getByRole('button',{name:'Estudio',exact:true}).click();
      await page.getByRole('button',{name:'Guía de cobertura · 40 temas',exact:true}).click();
      assert.equal(await page.locator('main details > summary').count(),40);
      await page.getByRole('button',{name:'Abrir manual didáctico · 40 temas',exact:true}).click();
      assert.equal(await page.locator('main button.option').count(),40);
      for(const i of [0,7,15,19,31,39]){
        await page.locator('main button.option').nth(i).click();
        assert.equal(await page.locator('main .didactic-concept').count(),3);
        assert.equal(await page.locator('main .didactic-card').count(),2);
        assert.match(await page.locator('main').innerText(),/preguntas vinculadas practicadas/);
        await page.locator('main .didactic-card summary').first().click();
        assert.ok(await page.locator('main .didactic-card p').first().isVisible());
        await page.getByText('Ver solución razonada',{exact:true}).click();
        assert.ok(await page.locator('main .didactic-warning').isVisible());
        await page.getByRole('button',{name:'Marcar lección como estudiada',exact:true}).click();
        await page.getByRole('button',{name:'Volver al manual',exact:true}).click();
      }
      assert.equal(await page.evaluate(()=>s.didacticRead.length),6);
      await page.getByRole('button',{name:'Volver al programa',exact:true}).click();
      for(const row of await page.locator('main details').all()){assert.ok(await row.locator('a[href^="https://"]').count()>0);assert.match(await row.textContent(),/Ruta de estudio/);}
      await page.locator('main details').nth(12).locator('summary').click();
      await page.getByRole('button',{name:'Ordenanza de taxi · documentación del conductor',exact:true}).click();
      await page.getByRole('button',{name:'Practicar 4 preguntas',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/1 \/ 4/);
      await page.locator('nav').getByRole('button',{name:'Estudio',exact:true}).click();
      await page.getByRole('button',{name:'Unidades de profundización',exact:true}).click();
      await page.getByRole('button',{name:/Código Penal · garantías, delito y tentativa/}).click();
      await page.getByRole('button',{name:'Practicar 8 preguntas',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/1 \/ 8/);
      await page.locator('nav').getByRole('button',{name:'Entreno',exact:true}).click();
      await page.getByRole('button',{name:'Inglés B1',exact:true}).click();
      assert.equal(await page.getByRole('button',{name:/Francés/}).count(),0);
      await page.getByRole('button',{name:/Empezar inglés/}).click();
      assert.match(await page.locator('#lang-question').innerText(),/1\/10/);
      await page.locator('#lang-question button.option').first().click();
      assert.equal(await page.locator('#lang-question button.answer-correct').count(),1);
      assert.equal(await page.locator('#lang-question button.option[aria-disabled="true"]').count(),3);
      await page.locator('nav').getByRole('button',{name:'Test',exact:true}).click();
      await page.getByRole('button',{name:'Simulacro cultural · 95 minutos',exact:true}).click();
      await page.getByRole('button',{name:'Comenzar 95 minutos',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/Pregunta 1 \/ 95/);
      const draft=await page.evaluate(()=>JSON.parse(localStorage.getItem('mpa-campus')).mockDraft);
      assert.equal(draft.items.length,95);
      assert.equal(new Set(draft.items).size,95);
      assert.ok(draft.items.slice(80,90).every(x=>x<0));
      await page.locator('main button.option').first().click();
      await page.reload();
      await page.locator('nav').getByRole('button',{name:'Test',exact:true}).click();
      await page.getByRole('button',{name:'Recuperar sesión',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/Pregunta 1 \/ 95/);
      page.once('dialog',d=>d.accept());
      await page.getByRole('button',{name:'Finalizar',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/Reservas excluidas/);
      await audit('Simulacro cultural resultado');
      await page.locator('nav').getByRole('button',{name:'Entreno',exact:true}).click();
      assert.equal(await page.locator('#psy-mode optgroup').count(),5);
      assert.equal(await page.locator('#psy-mode option').count(),26);
      for(const mode of ['15','16','17','18','19','24']){
        await page.locator('#psy-mode').selectOption(mode);
        await page.getByRole('button',{name:'Nuevo ejercicio',exact:true}).click();
        assert.equal(await page.locator('#psy .psych-visual-option svg').count(),4);
        await page.locator('#psy .psych-visual-option').first().click();
        assert.equal(await page.locator('#pf .psych-correction svg').count(),1);
      }
      for(const correct of [true,false]){
        await page.locator('#psy-mode').selectOption('15');
        await page.getByRole('button',{name:'Nuevo ejercicio',exact:true}).click();
        const solution=await page.evaluate(()=>psychCurrent.choices.indexOf(psychCurrent.sol));
        const selected=correct?solution:(solution+1)%4;
        const before=await page.evaluate(()=>s.psyHistory?.length||0);
        await page.locator('#psy button.option').nth(selected).click();
        assert.equal(await page.locator('#psy button.answer-correct').count(),1);
        assert.equal(await page.locator('#psy button.answer-incorrect').count(),correct?0:1);
        assert.equal(await page.locator('#psy button.answer-selected').count(),1);
        assert.match(await page.locator('#psy button.option').nth(selected).innerText(),correct?/Correcta · tu respuesta/:/Incorrecta · tu respuesta/);
        await page.evaluate(i=>checkPsy(i),(selected+1)%4);
        assert.equal(await page.evaluate(()=>s.psyHistory.length),before+1);
        assert.equal(await page.locator('#psy button.option[aria-disabled="true"]').count(),4);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
        await audit(correct?'Psicotécnico correcto':'Psicotécnico incorrecto');
      }
      await audit('Psicotécnico visual');
      const backupChecks=await page.evaluate(()=>{
        let valid=true;for(let mode=0;mode<25;mode++){for(let j=0;j<20;j++){const x=psychExtended(mode);if(x.display&&safePsychMarkup(x.display)===null)valid=false;if(x.visualChoices?.some(v=>safePsychMarkup(v)===null))valid=false;}}
        const malformed=JSON.parse(JSON.stringify(s));malformed.questionHistory={bad:{attempts:1,correct:2}};
        let prototypeRejected=false;try{safeStateParse('{"__proto__":{"bad":1}}')}catch{prototypeRejected=true}
        return {valid,backup:validateBackup(JSON.parse(JSON.stringify(s))),bad:!validateBackup(malformed),prototypeRejected,script:safePsychMarkup('<svg><script>alert(1)</script></svg>')===null,event:safePsychMarkup('<svg onload="alert(1)"></svg>')===null,foreign:safePsychMarkup('<svg><foreignObject><div>test</div></foreignObject></svg>')===null};
      });
      assert.ok(Object.values(backupChecks).every(Boolean),JSON.stringify(backupChecks));
      await page.getByRole('button',{name:'Simulacro psicotécnico · 53 minutos',exact:true}).click();
      await page.getByRole('button',{name:'Comenzar 53 minutos',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/Pregunta 1 \/ 85/);
      await page.locator('main button.option').first().click();
      await page.getByRole('button',{name:'Siguiente',exact:true}).click();
      await page.getByRole('button',{name:'Guardar y salir',exact:true}).click();
      await page.reload();
      await page.locator('nav').getByRole('button',{name:'Entreno',exact:true}).click();
      await page.getByRole('button',{name:'Simulacro psicotécnico · 53 minutos',exact:true}).click();
      await page.getByRole('button',{name:'Recuperar simulacro guardado',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/Pregunta 2 \/ 85/);
      await page.getByRole('button',{name:'Anterior',exact:true}).click();
      assert.match(await page.locator('#psych-selected').innerText(),/Respuesta seleccionada: A/);
      assert.equal(await page.locator('main button.answer-pending').count(),1);
      assert.equal(await page.locator('main .answer-correct, main .answer-incorrect').count(),0);
      page.once('dialog',d=>d.accept());
      await page.getByRole('button',{name:'Finalizar simulacro',exact:true}).click();
      await page.getByRole('heading',{name:'Resultado del simulacro',exact:true}).waitFor();
      assert.equal(await page.locator('main details > summary .answer-result').count(),85);
      await page.locator('main details').first().locator('summary').click();
      assert.equal(await page.locator('main details').first().locator('.answer-review-option.answer-correct').count(),1);
      await page.locator('nav').getByRole('button',{name:'Estudio',exact:true}).click();
      await page.getByRole('button',{name:'Guía de cobertura · 40 temas',exact:true}).click();
      for(const [index,title,count] of [[4,'Estatuto de Madrid · instituciones e investidura',9],[6,'Capitalidad de Madrid · Pleno y organización',8],[37,'Igualdad efectiva · discriminación y garantías',7],[38,'Ley 4/2023 · conceptos y protección frente a discriminación',6],[36,'Violencia de género · derechos y asistencia',6]]) {
        await page.locator('main article > details').nth(index).locator('summary').click();
        await page.getByRole('button',{name:title,exact:true}).click();
        await page.getByRole('button',{name:'Practicar '+count+' preguntas',exact:true}).click();
        assert.match(await page.locator('main').innerText(),new RegExp('1 / '+count));
        await page.locator('nav').getByRole('button',{name:'Estudio',exact:true}).click();
        await page.getByRole('button',{name:'Guía de cobertura · 40 temas',exact:true}).click();
      }
      const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('mpa-campus')));
      assert.equal(persisted.read[0],1);
      assert.equal(persisted.scores[0],'QA anterior');
      assert.equal(await page.evaluate(()=>typeof window.fetch),'function');
      const corpus=await page.evaluate(async()=>await (await fetch('./constitution.json')).json());
      assert.equal(Object.keys(corpus.articles).length,169);
      assert.equal(corpus.additional.length,4);
      assert.equal(corpus.transitional.length,9);
      assert.deepEqual(errors,[]);
      if(name==='chromium'){
        await page.evaluate(async()=>{await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Service worker not ready after 15s')),15000))]);});
        await page.reload();
        await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
        await context.setOffline(true);
        await page.reload();
        await page.getByText('Tu jornada de estudio',{exact:true}).waitFor();
        const offline=await page.evaluate(async()=>await(await fetch('./constitution.json')).json());
        assert.equal(Object.keys(offline.articles).length,169);
        const catalog=await page.evaluate(async()=>await(await fetch('./leyes/index.json')).json());
        assert.equal(catalog.laws.length,8);
        let legalTotal=0;
        for(const law of catalog.laws){
          const snapshot=await page.evaluate(async(slug)=>await(await fetch('./leyes/'+slug+'.json')).json(),law.slug);
          assert.equal(snapshot.articles.length,law.count);
          legalTotal+=snapshot.articles.length;
        }
        assert.equal(legalTotal,1283);
        const extra=await page.evaluate(async()=>await(await fetch('./leyes-ampliadas/index.json')).json());
        assert.equal(extra.laws.length,8);
        let extraTotal=0;
        for(const law of extra.laws){
          const snapshot=await page.evaluate(async(slug)=>await(await fetch('./leyes-ampliadas/'+slug+'.json')).json(),law.slug);
          assert.equal(snapshot.articles.length,law.count);
          assert.equal(new Set(snapshot.articles.map(a=>a.number)).size,law.count);
          extraTotal+=snapshot.articles.length;
        }
        assert.equal(extraTotal,720);
        assert.equal(legalTotal+extraTotal,2003);
        assert.ok(await page.evaluate(async()=>{let r=await fetch('./media/police-promotion.webp');return r.ok&&(await r.blob()).size>1000}));
        await page.locator('nav').getByRole('button',{name:'Estudio',exact:true}).click();
        await page.getByRole('button',{name:'Biblioteca de fuentes oficiales',exact:true}).click();
        await page.getByRole('button',{name:/Normativa sin conexión/}).click();
        await page.getByRole('button',{name:/Código Penal · LO 10\/1995/}).click();
        await page.locator('#law-query').fill('379');
        await page.getByRole('button',{name:/Artículo 379/}).click();
        assert.match(await page.locator('main').innerText(),/Artículo 379/);
        await audit('Lector jurídico offline');
        await page.locator('nav').getByRole('button',{name:'Estudio',exact:true}).click();
        await page.getByRole('button',{name:'Biblioteca de fuentes oficiales',exact:true}).click();
        await page.getByRole('button',{name:/Normativa sin conexión/}).click();
        await page.getByRole('button',{name:/Extranjería · LO 4\/2000/}).click();
        await page.locator('#law-query').fill('2 bis');
        await page.getByRole('button',{name:/Artículo 2 bis/}).click();
        assert.match(await page.locator('main').innerText(),/Artículo 2 bis/);
        assert.match(await page.getByRole('link',{name:'Ver artículo en BOE'}).getAttribute('href'),/#a2\.bis$/);
        await audit('Extranjería offline');
        await context.setOffline(false);
      }
      console.log(name+': functional checks passed');
    } finally {await browser.close();}
  }
  fs.writeFileSync('accessibility-report.json',JSON.stringify(reports,null,2));
  const count=reports.reduce((n,r)=>n+r.violations.length,0);
  console.log('Accessibility findings (view/rule pairs): '+count);
  if(count){console.error('Accessibility findings require review.');process.exitCode=1;}
})().catch(err=>{console.error(err);fs.writeFileSync('accessibility-report.json',JSON.stringify(reports,null,2));process.exitCode=1;});
