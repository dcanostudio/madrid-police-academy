'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {extractBank,classifyBank}=require('../core/content-bank.cjs');
const cross=require('../core/national-crosswalk-r2.json');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'edition-data/policia-nacional/draft');
const read=p=>JSON.parse(fs.readFileSync(path.join(dir,p),'utf8'));
const index=read('index.json');
assert.equal(index.edition,'policia-nacional');assert.equal(index.releaseAllowed,false);
assert.equal(index.topics.length,45);assert.equal(index.candidateCount,1389);
const source=extractBank(fs.readFileSync(path.join(root,'app.js'),'utf8'),fs.readFileSync(path.join(root,'theory-v661.js'),'utf8'));
const classified=classifyBank(source,cross.ranges).filter(q=>q.status==='candidate');
const expected=new Map(classified.map(q=>[q.sourceId,q]));
const actual=new Set();
for(const topic of index.topics){
 assert.ok(topic.id>=1&&topic.id<=45);assert.equal(topic.review,'pending');
 const file='tema-'+String(topic.id).padStart(2,'0')+'.json';
 if(!topic.candidateCount){assert.ok(!fs.existsSync(path.join(dir,file)));continue}
 const group=read(file);assert.equal(group.releaseAllowed,false);assert.equal(group.edition,index.edition);assert.equal(group.topic,topic.id);assert.equal(group.questions.length,topic.candidateCount);
 for(const q of group.questions){assert.ok(!actual.has(q.sourceId));assert.deepEqual(q,expected.get(q.sourceId));assert.equal(q.nationalTopic,topic.id);actual.add(q.sourceId)}
}
assert.equal(actual.size,1389);assert.equal(actual.size,expected.size);
const municipal=require('../core/municipal-artifact-r1.json');
assert.ok(municipal.files.every(f=>!f.path.startsWith('edition-data/')));
console.log('National editorial bank: 45 indexed topics, 1389 original candidates, exact source parity, no approved content, excluded from Municipal artifact');
