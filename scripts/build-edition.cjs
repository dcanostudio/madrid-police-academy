'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {validateInventory,validateRuntime}=require('../core/artifact-policy.cjs');
const config=require('../core/edition-profiles.json'),inventory=require('../core/municipal-artifact-r1.json');
const root=path.resolve(__dirname,'..'),[id,flag,destination]=process.argv.slice(2);
if(id!=='policia-local'||flag!=='--qa'||!destination||process.argv.length!==5)throw Error('Only isolated Municipal QA is enabled: node scripts/build-edition.cjs policia-local --qa /new/path');
if(config.distribution.publicationEnabled||config.editions[id].releaseAllowed)throw Error('Unexpected release authorization; review this QA-only builder');
const out=path.resolve(destination),parent=path.dirname(out);
if(fs.existsSync(out)||!fs.statSync(parent).isDirectory())throw Error('Destination must be new with existing parent');
const paths=validateInventory(inventory.files);
function checked(entry){
 const source=path.join(root,entry.path);
 let probe=root;
 for(const component of entry.path.split('/')){probe=path.join(probe,component);if(fs.lstatSync(probe).isSymbolicLink())throw Error('Symlink forbidden: '+entry.path)}
 if(!fs.lstatSync(source).isFile())throw Error('Not a regular file: '+entry.path);
 const b=fs.readFileSync(source),hash=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 if(hash!==entry.sha||b.length!==entry.size)throw Error('Pinned source differs: '+entry.path);
 return b;
}
const read=p=>checked(inventory.files.find(x=>x.path===p)).toString('utf8');
const release=validateRuntime(read,paths,config.editions[id]);
if(release.build!==inventory.build||release.version!==inventory.version)throw Error('Build mismatch');
const tmp=fs.mkdtempSync(path.join(parent,'.opositor-qa-'));
try{
 for(const entry of inventory.files){
  const dest=path.join(tmp,entry.path);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,checked(entry),{flag:'wx'});
 }
 if(fs.existsSync(out))throw Error('Destination appeared during build');
 fs.renameSync(tmp,out);
 console.log(JSON.stringify({edition:id,mode:'qa-only',files:paths.size,bytes:inventory.bytes,build:release.build,output:out}));
}catch(e){fs.rmSync(tmp,{recursive:true,force:true});throw e}
