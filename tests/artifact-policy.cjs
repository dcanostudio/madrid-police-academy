'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto');
const {validateInventory,validateRuntime}=require('../core/artifact-policy.cjs');
const inv=require('../core/municipal-artifact-r1.json'),config=require('../core/edition-profiles.json');
const root=path.resolve(__dirname,'..'),profile=config.editions['policia-local'];
const paths=validateInventory(inv.files);
for(const p of ['policia-nacional/index.html','core/edition-profiles.json','core/national-crosswalk-r2.json','../app.js','scripts/export-edition-content.cjs'])assert.throws(()=>validateInventory([...inv.files,{...inv.files[0],path:p}]),/Disallowed/);
assert.throws(()=>validateInventory([...inv.files,inv.files[0]]),/Duplicate/);
assert.throws(()=>validateInventory(inv.files.filter(x=>x.path!=='sw.js')),/Missing/);
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
assert.equal(validateRuntime(read,paths,profile).build,inv.build);
assert.throws(()=>validateRuntime(p=>p==='manifest.webmanifest'?JSON.stringify({...JSON.parse(read(p)),name:'Wrong edition'}):read(p),paths,profile),/identity/);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'opositor-build-test-')),out=path.join(tmp,'municipal');
try{
 execFileSync(process.execPath,[path.join(root,'scripts/build-edition.cjs'),'policia-local','--qa',out],{stdio:'inherit'});
 const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(d,x.name)):[path.relative(out,path.join(d,x.name)).split(path.sep).join('/')]);
 assert.deepEqual(walk(out).sort(),[...paths].sort());
 for(const e of inv.files){const b=fs.readFileSync(path.join(out,e.path));assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),e.sha)}
 assert.throws(()=>execFileSync(process.execPath,[path.join(root,'scripts/build-edition.cjs'),'policia-nacional','--qa',path.join(tmp,'national')],{stdio:'pipe'}));
 assert.throws(()=>execFileSync(process.execPath,[path.join(root,'scripts/build-edition.cjs'),'policia-local','--release',path.join(tmp,'release')],{stdio:'pipe'}));
 assert.throws(()=>execFileSync(process.execPath,[path.join(root,'scripts/build-edition.cjs'),'policia-local','--qa',out],{stdio:'pipe'}));
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
console.log('Pinned Municipal QA artifact: exact inventory, hashes, dependency closure and rejection of other editions OK');
