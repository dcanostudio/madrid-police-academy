// Validate the literal-review bank against the versioned official corpus.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const clean=p=>p.replace(/^\s*(?:\d+[.ªº)]|[a-z]\))\s*/i,'').trim();
const units=vm.runInNewContext(read('theory-v661.js')+'\n;supplementalV661Modules');
const literal=units.filter(u=>u.kind==='literal-review');
assert.equal(literal.length,42);
assert.equal(literal.reduce((s,u)=>s+u.questions.length,0),759);
const stems=new Set(units.filter(u=>u.kind!=='literal-review').flatMap(u=>u.questions.map(q=>normalize(q[0]))));
const passages=new Set(),cache=new Map(),distribution={};
for(const u of literal){
  assert.equal(u.scope,'common');
  if(!cache.has(u.lawSlug))cache.set(u.lawSlug,JSON.parse(read('leyes/'+u.lawSlug+'.json')));
  const law=cache.get(u.lawSlug);assert.equal(law.source,u.source);
  for(const q of u.questions){
    assert.equal(q.length,4);assert.equal(q[1].length,3);assert.equal(new Set(q[1].map(normalize)).size,3);
    assert.ok(Number.isInteger(q[2])&&q[2]>=0&&q[2]<3);
    assert.ok(!stems.has(normalize(q[0])));stems.add(normalize(q[0]));
    const m=q[0].match(/^Precisión normativa · (.+), art\. (.+?)\. ¿Qué expresión completa literalmente este fragmento\? «(.+)»$/u);
    assert.ok(m,'Unparseable question '+q[0]);assert.equal(m[3].split('____').length,2);
    const art=law.articles.find(a=>a.number===m[2]);assert.ok(art,'Missing source article '+m[2]);
    const reconstructed=m[3].replace('____',q[1][q[2]]);
    assert.ok(art.paragraphs.map(clean).includes(reconstructed),'Correct answer does not reconstruct the source');
    for(let i=0;i<3;i++)if(i!==q[2])assert.ok(!art.paragraphs.map(clean).includes(m[3].replace('____',q[1][i])),'Distractor is also a literal source');
    const k=normalize(reconstructed);assert.ok(!passages.has(k),'Repeated passage');passages.add(k);
    assert.ok(q[3].includes(reconstructed)&&q[3].includes(q[1][q[2]]),'Missing explanation/source context');
    distribution[u.lawSlug]=(distribution[u.lawSlug]||0)+1;
  }
}
assert.equal(passages.size,759);
console.log('759 distinct literal questions verified against source paragraphs',distribution);
