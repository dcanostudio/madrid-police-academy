// Isolated service-worker lifecycle regression: no network or device dependencies.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const scope='https://example.test/academy/';
const build=116,current='mpa-campus-85',previous='mpa-campus-84';
function harness(mode='valid'){
 const stores=new Map([[previous,new Map([[scope+'app.js?v=115','APP_BUILD=115']])],['opositor-audio-sereno-v1',new Map()]]);
 const events={};let skipped=0,claimed=0,network=0;
 const key=r=>typeof r==='string'?new URL(r,scope).href:r.url;
 const html='<script src="theory-v661.js?v=116"></script><script src="app.js?v=116"></script><link href="media/campus-approved.css?v=116">';
 const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());const map=stores.get(name);return {async addAll(reqs){for(const r of reqs){assert.equal(r.cache,'reload');const url=key(r);if(mode==='interrupted'&&url.endsWith('constitution.json'))throw Error('network');map.set(url,url.endsWith('/app.js?v=116')?(mode==='wrong-script'?'APP_BUILD=115':'APP_BUILD=116'):(url===scope||url.endsWith('/index.html'))?(mode==='wrong-html'?html.replaceAll('116','115'):html):'asset')}},async match(r){const value=map.get(key(r));return value===undefined?undefined:new Response(value)}}},async delete(name){return stores.delete(name)},async keys(){return [...stores.keys()]}};
 const self={registration:{scope},clients:{async claim(){claimed++}},async skipWaiting(){skipped++},addEventListener(type,fn){events[type]=fn}};
 vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,caches,URL,Request,Response,location:{origin:'https://example.test'},fetch:async()=>{network++;return new Response('network')},Error});
 const life=type=>new Promise((resolve,reject)=>events[type]({waitUntil:p=>p.then(resolve,reject)}));
 const fetchEvent=(path,mode='same-origin')=>{let result;events.fetch({request:{url:new URL(path,scope).href,method:'GET',mode},respondWith:p=>{result=p}});return result};
 return {stores,life,fetchEvent,events,get skipped(){return skipped},get claimed(){return claimed},get network(){return network}};
}
(async()=>{
 for(const mode of ['interrupted','wrong-html','wrong-script']){const h=harness(mode);await assert.rejects(h.life('install'));assert.equal(h.skipped,0);assert.ok(!h.stores.has(current));assert.ok(h.stores.has(previous));assert.ok(h.stores.has('opositor-audio-sereno-v1'))}
 const h=harness();h.stores.set('mpa-campus-80',new Map());await h.life('install');assert.equal(h.skipped,1);await h.life('activate');assert.equal(h.claimed,1);assert.ok(!h.stores.has('mpa-campus-80'));assert.ok(h.stores.has(previous));assert.ok(h.stores.has('opositor-audio-sereno-v1'));
 const nav=await h.fetchEvent('?v=117','navigate');assert.match(await nav.text(),/app.js\?v=116/);
 assert.equal(await(await h.fetchEvent('app.js?v=115')).text(),'APP_BUILD=115');
 assert.equal((await h.fetchEvent('app.js?v=117')).type,'error');assert.equal(h.network,0);
 assert.equal(h.fetchEvent('version.json?t=1'),undefined);assert.equal(h.fetchEvent('audio/sereno-v1/tema-01.mp3'),undefined);
 assert.equal(await(await h.fetchEvent('notices.json')).text(),'network');assert.equal(h.network,1);
 let answer;h.events.message({data:{type:'OPOSITOR_BUILD'},ports:[{postMessage:x=>answer=x}]});assert.equal(answer.build,build);
 console.log('SW lifecycle: coherent install, interrupted/mixed releases, retained generation, offline navigation and version handshake OK');
})().catch(e=>{console.error(e);process.exitCode=1});
