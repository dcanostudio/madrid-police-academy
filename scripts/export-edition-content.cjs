'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {extractBank,classifyBank}=require('../core/content-bank.cjs');
const crosswalk=require('../core/national-crosswalk-r2.json');
const root=path.resolve(__dirname,'..'),dest=process.argv[2];
if(!dest)throw Error('Usage: node scripts/export-edition-content.cjs <new-output-directory>');
const out=path.resolve(dest);
if(fs.existsSync(out))throw Error('Output directory must not already exist');
function source(name){
 const bytes=fs.readFileSync(path.join(root,name));
 const hash=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 if(hash!==crosswalk.sourceBlobs[name])throw Error('Source changed: '+name+'; review crosswalk before exporting');
 return bytes.toString('utf8');
}
const bank=extractBank(source('app.js'),source('theory-v661.js'));
const inventory=classifyBank(bank,crosswalk.ranges);
const counts=inventory.reduce((o,q)=>(o[q.status]=(o[q.status]||0)+1,o),{});
for(const k of Object.keys(crosswalk.counts))if(counts[k]!==crosswalk.counts[k])throw Error('Count mismatch: '+k);
fs.mkdirSync(out,{recursive:false});
const write=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
write('municipal-source-bank.json',{source:crosswalk.baseline,questions:bank.questions,units:bank.units});
write('national-candidates.json',{source:crosswalk.baseline,releaseAllowed:false,questions:inventory.filter(q=>q.status==='candidate')});
write('national-review.json',{source:crosswalk.baseline,questions:inventory.filter(q=>q.status==='scope-review')});
write('national-excluded-ids.json',inventory.filter(q=>q.status==='excluded').map(q=>q.sourceId));
write('inventory.json',inventory.map(({id,sourceId,sourceUnitId,nationalTopic,status,legalReview,pedagogicalReview})=>({id,sourceId,sourceUnitId,nationalTopic,status,legalReview,pedagogicalReview})));
console.log(JSON.stringify(counts));
