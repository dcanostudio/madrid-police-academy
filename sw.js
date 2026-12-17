// Each build installs a coherent offline snapshot before it can control pages.
const BUILD=123,CACHE='mpa-campus-91',PREVIOUS='mpa-campus-90';
const FILES=['./apuntes/biblioteca.js','./apuntes/pdf.min.mjs','./apuntes/pdf.worker.min.mjs','./','./index.html','./theory-v661.js?v=123','./app.js?v=123','./media/campus-approved.css?v=123','./manifest.webmanifest','./icon.svg','./emblem.svg','./notices.json','./constitution.json','./leyes/index.json','./leyes/codigo-penal.json','./leyes/procedimiento.json','./leyes/regimen-local.json','./leyes/seguridad-ciudadana.json','./leyes/fuerzas-seguridad.json','./leyes/riesgos-laborales.json','./leyes/coordinacion-madrid.json','./leyes/disciplina.json','./leyes-ampliadas/index.json','./leyes-ampliadas/estatuto-madrid.json','./leyes-ampliadas/capitalidad.json','./leyes-ampliadas/igualdad.json','./leyes-ampliadas/violencia-genero.json','./leyes-ampliadas/derechos-lgtbi.json','./leyes-ampliadas/trafico.json','./leyes-ampliadas/circulacion.json','./leyes-ampliadas/extranjeria.json','./media/police-promotion.webp','./media/athletics.webp','./media/police-traffic.webp','./media/police-vehicle.webp','./media/police-uniform.webp','./media/exam.webp','./media/logic.webp','./media/study.webp','./media/runner.webp','./media/credits.json'];
const absolute=path=>new URL(path,self.registration.scope).href;
async function installRelease(){
 try{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(path=>new Request(absolute(path),{cache:'reload'})));
  for(const path of ['./','./index.html']){
   const response=await cache.match(absolute(path));const html=response&&await response.text();
   if(!html||!['app.js','theory-v661.js','media/campus-approved.css'].every(asset=>html.includes(asset+'?v='+BUILD)))throw Error('Release HTML mismatch: '+path);
  }
  const response=await cache.match(absolute('./app.js?v='+BUILD));
  if(!response||!new RegExp('APP_BUILD='+BUILD+'\\b').test(await response.text()))throw Error('Release script mismatch');
 }catch(e){await caches.delete(CACHE);throw e}
 await self.skipWaiting();
}
self.addEventListener('install',e=>e.waitUntil(installRelease()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mpa-campus-')&&k!==CACHE&&k!==PREVIOUS).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data?.type==='OPOSITOR_BUILD'&&e.ports?.[0])e.ports[0].postMessage({build:BUILD})});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.href.startsWith(absolute('./policia-nacional/')))return;
 if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope)||u.pathname.endsWith('/version.json')||u.pathname.includes('/audio/'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(e.request.mode==='navigate')return await cache.match(absolute('./index.html'))||Response.error();
  const hit=await cache.match(e.request);
  if(hit&&!u.pathname.endsWith('/notices.json'))return hit;
  if(u.searchParams.has('v')&&/\/(?:app\.js|theory-v661\.js|campus-approved\.css)$/.test(u.pathname)){
   const previous=await caches.open(PREVIOUS);const old=await previous.match(e.request);
   // Never substitute a network asset of a different generation for a versioned core asset.
   return old||Response.error();
  }
  try{const r=await fetch(e.request);if(r.ok)return r}catch(e){}
  return hit||Response.error();
 })());
});
