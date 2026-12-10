'use strict';
function extractBank(s,t){
  function read(source,start){
    let stack=[],quote=false,esc=false;
    for(let j=start;j<source.length;j++){
      const c=source[j];
      if(quote){if(esc)esc=false;else if(c==="\\")esc=true;else if(c==='"')quote=false;continue}
      if(c==='"'){quote=true;continue}
      if(c==="["||c==="{")stack.push(c);
      else if(c==="]"||c==="}"){stack.pop();if(!stack.length)return JSON.parse(source.slice(start,j+1))}
    }
    throw Error("Unterminated JSON literal");
  }
  function decl(source,name){const m=new RegExp("\\bconst "+name+"\\s*=\\s*").exec(source);if(!m)throw Error("Missing "+name);return read(source,m.index+m[0].length)}
  const rows=decl(s,"questions").map(q=>({q,unit:null}));
  for(const m of s.matchAll(/questions\.push\(\.\.\.(?=\[)/g))rows.push(...read(s,m.index+m[0].length).map(q=>({q,unit:null})));
  if(rows.length!==66)throw Error("Unexpected legacy bank");
  const labels=decl(s,"constitutionLabels"),notes=decl(s,"ceStudyNotes");
  if(labels.length!==169||notes.length!==169)throw Error("Unexpected Constitution index");
  for(let n=1;n<=169;n++){let opts=[n,(n+7)%169+1,(n+36)%169+1].map(x=>"Artículo "+x),c=n%3;[opts[0],opts[c]]=[opts[c],opts[0]];rows.push({q:["¿En qué artículo de la Constitución se estudia "+labels[n-1].toLowerCase()+"?",opts,c,"CE, art. "+n+". "+notes[n-1]],unit:null})}
  const units=decl(s,"legalModules");
  for(const m of s.matchAll(/legalModules\.push\(\.\.\.(?=\[)/g))units.push(...read(s,m.index+m[0].length));
  for(const m of s.matchAll(/(?:for\(const unit of (\w+)\)|\{const unit=(\w+),moduleId=legalModules.length)/g)){
    const name=m[1]||m[2];if(!/Modules?\d*$/.test(name))continue;
    const value=decl(name==="supplementalV661Modules"?t:s,name);units.push(...(Array.isArray(value)?value:[value]));
  }
  for(let i=0;i<units.length;i++){for(const q of units[i].questions)rows.push({q,unit:i})}
  if(rows.length!==3000||units.length!==196)throw Error("Unexpected source bank dimensions");
  const normalized=x=>x.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const stems=new Set();
  const questions=rows.map(({q,unit},sourceId)=>{
    if(!Array.isArray(q)||q.length!==4||typeof q[0]!=="string"||!q[0].trim()||!Array.isArray(q[1])||q[1].length!==3||!q[1].every(x=>typeof x==="string"&&x.trim())||!Number.isInteger(q[2])||q[2]<0||q[2]>2||typeof q[3]!=="string"||!q[3].trim())throw Error("Invalid question "+sourceId);
    const key=normalized(q[0]);if(stems.has(key)||new Set(q[1].map(normalized)).size!==3)throw Error("Duplicate question or option "+sourceId);stems.add(key);
    return {sourceId,id:"op-municipal-"+sourceId,stem:q[0],options:q[1],correctIndex:q[2],referenceAndExplanation:q[3],sourceUnitId:unit,sourceUrl:unit===null?null:units[unit].source||null};
  });
  return {questions,units:units.map(({questions,...u},sourceUnitId)=>({sourceUnitId,...u,questionIds:rows.flatMap((x,i)=>x.unit===sourceUnitId?[i]:[])}))};
}
function classifyBank(bank,ranges){
 const membership=new Map();
 for(const [key,value] of Object.entries(ranges)){for(const part of value.split(",")){const [lo,hi=lo]=part.split("-").map(Number);if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<0||hi<lo||hi>=bank.questions.length)throw Error("Invalid range "+part);for(let i=lo;i<=hi;i++){if(membership.has(i))throw Error("Overlapping ID "+i);membership.set(i,key)}}}
 if(membership.size!==bank.questions.length)throw Error("Incomplete classification");
 return bank.questions.map(q=>{const key=membership.get(q.sourceId);return {...q,nationalTopic:/^\d+$/.test(key)?Number(key):null,status:key==="excluded"?"excluded":key==="review"?"scope-review":"candidate",legalReview:"pending",pedagogicalReview:"pending"}});
}
module.exports={extractBank,classifyBank};
