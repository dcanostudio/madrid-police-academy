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
      await page.getByRole('button',{name:/Tu música/}).click();
      assert.equal(await page.locator('a[href^="https://open.spotify.com/playlist/"]').count(),4);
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
      await page.getByRole('button',{name:'Continuar',exact:true}).click();
      assert.match(await page.locator('main').innerText(),/2 \/ 20/);
      await audit('Práctica focalizada');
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
        assert.ok(await page.evaluate(async()=>{let r=await fetch('./media/police-promotion.webp');return r.ok&&(await r.blob()).size>1000}));
        await page.locator('nav').getByRole('button',{name:'Estudio',exact:true}).click();
        await page.getByRole('button',{name:'Biblioteca de fuentes oficiales',exact:true}).click();
        await page.getByRole('button',{name:/Normativa sin conexión/}).click();
        await page.getByRole('button',{name:/Código Penal · LO 10\/1995/}).click();
        await page.locator('#law-query').fill('379');
        await page.getByRole('button',{name:/Artículo 379/}).click();
        assert.match(await page.locator('main').innerText(),/Artículo 379/);
        await audit('Lector jurídico offline');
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
