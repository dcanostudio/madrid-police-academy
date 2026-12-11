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
   assert.deepEqual(errors,[]);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow');
   console.log(browserType.name()+': original practice engine and UI complete 20-question session + adaptive review');
  }finally{await browser.close()}
 }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
