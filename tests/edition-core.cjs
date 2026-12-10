'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const profiles=require('../core/edition-profiles.json'),crosswalk=require('../core/national-crosswalk-r2.json');
const {extractBank,classifyBank}=require('../core/content-bank.cjs');
const root=path.resolve(__dirname,'..');
const active=Object.values(profiles.editions).filter(x=>x.status==='active-development');
for(const k of ['storageKey','cachePrefix','audioCache','deploymentPath'])assert.equal(new Set(active.map(x=>x[k])).size,active.length,k);
assert.equal(profiles.editions['policia-local'].storageKey,'mpa-campus');
assert.equal(profiles.editions['policia-nacional'].topicCount,45);
assert.equal(profiles.editions.bomberos.status,'planned');
function source(name){
 const b=fs.readFileSync(path.join(root,name));
 assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),crosswalk.sourceBlobs[name],name);
 return b.toString('utf8');
}
const bank=extractBank(source('app.js'),source('theory-v661.js'));
assert.equal(bank.questions.length,3000);assert.equal(bank.units.length,196);
const rows=classifyBank(bank,crosswalk.ranges);
assert.equal(rows.length,3000);assert.equal(new Set(rows.map(q=>q.id)).size,3000);
assert.deepEqual(rows.reduce((o,q)=>(o[q.status]=(o[q.status]||0)+1,o),{}),crosswalk.counts);
assert.ok(rows.filter(q=>q.status==='candidate').every(q=>q.nationalTopic>=1&&q.nationalTopic<=45&&q.legalReview==='pending'));
assert.equal(rows[0].stem,'¿Dónde reside la soberanía nacional?');
assert.equal(rows[7].status,'excluded');
assert.equal(rows[66].correctIndex,1);
assert.throws(()=>classifyBank(bank,{'2':'0-2999','3':'0'}));
console.log('Edition namespaces, source blob hashes, 3000 stable IDs, 196 units and R2 crosswalk OK');
