// Generate the National practice bank from the versioned shared corpus.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const raw=read('theory-v661.js');
const units=JSON.parse(raw.slice(raw.indexOf('=[')+1,raw.lastIndexOf(';')));
const rules=[
  {
    "topic": 8,
    "label": "Régimen disciplinario",
    "slug": "disciplina",
    "prefix": "LO 4/2010",
    "ranges": [
      [
        1,
        50
      ]
    ]
  },
  {
    "topic": 9,
    "label": "Fuerzas y Cuerpos de Seguridad",
    "slug": "fuerzas-seguridad",
    "prefix": "LO 2/1986",
    "ranges": [
      [
        1,
        54
      ]
    ]
  },
  {
    "topic": 14,
    "label": "Seguridad ciudadana",
    "slug": "seguridad-ciudadana",
    "prefix": "LO 4/2015",
    "ranges": [
      [
        1,
        54
      ]
    ]
  },
  {
    "topic": 16,
    "label": "Derecho Penal · Parte General",
    "slug": "codigo-penal",
    "prefix": "CP",
    "ranges": [
      [
        1,
        136
      ]
    ]
  },
  {
    "topic": 17,
    "label": "Derecho Penal · Parte Especial",
    "slug": "codigo-penal",
    "prefix": "CP",
    "ranges": [
      [
        138,
        156
      ],
      [
        163,
        177
      ],
      [
        178,
        194
      ]
    ]
  },
  {
    "topic": 18,
    "label": "Delitos contra el patrimonio",
    "slug": "codigo-penal",
    "prefix": "CP",
    "ranges": [
      [
        234,
        246
      ]
    ]
  },
  {
    "topic": 25,
    "label": "Prevención de riesgos laborales",
    "slug": "riesgos-laborales",
    "prefix": "Ley 31/1995",
    "ranges": [
      [
        1,
        54
      ]
    ]
  }
];
const laws=Object.fromEntries([...new Set(rules.map(r=>r.slug))].map(s=>[s,JSON.parse(read('leyes/'+s+'.json'))]));
function buildBanks(units,laws,rules){
  const check=(ok,message)=>{if(!ok)throw new Error(message);};
  const clean=p=>p.replace(/^\s*(?:\d+[.ªº)]|[a-z]\))\s*/i,'').trim();
  const used=new Set();
  return rules.map(rule=>{
    const law=laws[rule.slug],questions=[];
    for(const u of units.filter(u=>u.scope==='common'&&u.kind==='literal-review'&&u.lawSlug===rule.slug)){
      check(u.source===law.source,'Source mismatch '+rule.slug);
      for(const q of u.questions){
        const m=q[0].match(/^Precisión normativa · (.+), art\. (.+?)\. ¿Qué expresión completa literalmente este fragmento\? «(.+)»$/u);
        check(m&&m[1]===rule.prefix,'Invalid stem '+q[0]);
        const n=Number.parseInt(m[2],10);
        if(!rule.ranges.some(([lo,hi])=>n>=lo&&n<=hi))continue;
        if(rule.topic===17&&m[2]==='177 bis')continue;
        check(m[3].split('____').length===2&&q[1].length===3&&new Set(q[1]).size===3&&Number.isInteger(q[2])&&q[2]>=0&&q[2]<3,'Malformed question');
        const art=law.articles.find(a=>a.number===m[2]);
        check(art,'Missing source article '+m[2]);
        const paragraphs=art.paragraphs.map(clean);
        check(paragraphs.includes(m[3].replace('____',q[1][q[2]])),'Incorrect source reconstruction '+q[0]);
        q[1].forEach((v,i)=>{if(i!==q[2])check(!paragraphs.includes(m[3].replace('____',v)),'Ambiguous distractor');});
        check(!used.has(q[0]),'Duplicate question');used.add(q[0]);questions.push(q);
      }
    }
    check(questions.length>0,'Empty topic '+rule.topic);
    return {topic:rule.topic,label:rule.label,source:law.source,questions};
  });
}
const extraRules=[
  {
    "topic": 14,
    "label": "Seguridad ciudadana",
    "slug": "seguridad-ciudadana",
    "prefix": "LO 4/2015",
    "titles": [
      "Seguridad ciudadana · documentación y actuaciones",
      "Seguridad ciudadana · reuniones y policía administrativa",
      "Seguridad ciudadana · sanción, reparación y garantías procesales",
      "Seguridad ciudadana · infracciones y supuestos de convivencia",
      "Seguridad ciudadana · medidas, plazos y cobro"
    ]
  },
  {
    "topic": 16,
    "label": "Derecho Penal · Parte General",
    "slug": "codigo-penal",
    "prefix": "CP",
    "titles": [
      "Código Penal · clasificación y duración de penas",
      "Código Penal · suspensión y causas de extinción"
    ]
  },
  {
    "topic": 18,
    "label": "Delitos contra el patrimonio",
    "slug": "codigo-penal",
    "prefix": "CP",
    "titles": [
      "Código Penal · patrimonio y delimitación del hurto y robo"
    ]
  },
  {
    "topic": 23,
    "label": "Violencia de género · LO 1/2004",
    "slug": "violencia-genero",
    "prefix": "LO 1/2004",
    "titles": [
      "Violencia de género · prevención, información y atención accesible",
      "Violencia de género · asistencia jurídica, empleo y acreditación",
      "Violencia de género · ayudas, reparación y coordinación institucional",
      "Violencia de género · protección judicial y supuestos de coordinación"
    ]
  }
];
const ceSelection=[
  {
    "topic": 2,
    "label": "Constitución Española I",
    "groups": [
      [
        "legalModules",
        "Constitución: garantías y procedimientos",
        [
          0,
          1,
          2,
          3,
          4
        ]
      ],
      [
        "constitutionalV6Modules",
        "Constitución · fundamentos y reforma en profundidad",
        [
          1,
          2,
          3,
          4
        ]
      ],
      [
        "constitutionalV6Modules",
        "Constitución · derechos, límites y garantías aplicadas",
        [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11
        ]
      ]
    ]
  },
  {
    "topic": 3,
    "label": "Constitución Española II",
    "groups": [
      [
        "legalModules",
        "Constitución: garantías y procedimientos",
        [
          5,
          6,
          7,
          8,
          9,
          10,
          11
        ]
      ],
      [
        "constitutionalV6Modules",
        "Constitución · fundamentos y reforma en profundidad",
        [
          0,
          6,
          7,
          8,
          9,
          10,
          11
        ]
      ],
      [
        "constitutionalV6Modules",
        "Constitución · instituciones, Gobierno y organización territorial",
        [
          0,
          1,
          2,
          3,
          4,
          6,
          9,
          10,
          11,
          12,
          13
        ]
      ]
    ]
  }
];
function extractArray(text,name){const marker='const '+name+'=';const start=text.indexOf(marker)+marker.length;if(start<marker.length||text[start]!=='[')throw Error('Missing array '+name);let depth=0,string=false,escaped=false;for(let i=start;i<text.length;i++){const ch=text[i];if(string){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')string=false;}else if(ch==='"')string=true;else if(ch==='[')depth++;else if(ch===']'&&--depth===0)return JSON.parse(text.slice(start,i+1));}throw Error('Unterminated '+name);}
function appendReviewedCandidates(banks,units,extraLaws,extraRules,app,ce,ceSelection){
 const normalize=x=>x.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const used=new Set(banks.flatMap(b=>b.questions.map(q=>normalize(q[0]))));
 const skipped=[];
 function add(b,q){
   if(!Array.isArray(q)||q.length!==4||typeof q[0]!=='string'||!Array.isArray(q[1])||q[1].length!==3||q[1].some(x=>typeof x!=='string')||new Set(q[1].map(normalize)).size!==3||!Number.isInteger(q[2])||q[2]<0||q[2]>=3||typeof q[3]!=='string')throw Error('Invalid question '+q?.[0]);
   const key=normalize(q[0]);if(used.has(key)){skipped.push(q[0]);return;}used.add(key);b.questions.push(q);
 }
 for(const rule of extraRules){
   const law=extraLaws[rule.slug];let b=banks.find(x=>x.topic===rule.topic);
   if(!b){b={topic:rule.topic,label:rule.label,source:law.source,questions:[]};banks.push(b);}
   if(b.source!==law.source)throw Error('Source mismatch');
   for(const title of rule.titles){
     const matches=units.filter(u=>u.title===title&&u.scope==='common'&&u.kind!=='literal-review'&&u.source===law.source);
     if(matches.length!==1)throw Error('Missing unique module '+title);
     for(const q of matches[0].questions){
       const m=q[3].match(/^(.*?) arts?\. (\d+(?: (?:bis|ter|quater|quinquies))?)/u);
       if(!m||m[1]!==rule.prefix||!law.articles.some(a=>a.number===m[2])){skipped.push(q[0]);continue;}
       add(b,q);
     }
   }
 }
 for(const rule of ceSelection){
   const b={topic:rule.topic,label:rule.label,source:ce.source,questions:[]};
   for(const [arrayName,title,ids] of rule.groups){
     const modules=extractArray(app,arrayName).filter(u=>u.title===title&&u.source===ce.source);
     if(modules.length!==1)throw Error('Missing CE module '+title);
     for(const i of ids){
       const q=modules[0].questions[i];const m=q[3].match(/^CE arts?\. (\d+)/u);
       if(!m||!ce.articles[m[1]])throw Error('Missing constitutional citation '+q[3]);
       add(b,q);
     }
   }
   banks.push(b);
 }
 banks.sort((a,b)=>a.topic-b.topic);
 return {banks,skipped};
}
const extraLaws={'seguridad-ciudadana':laws['seguridad-ciudadana'],'codigo-penal':laws['codigo-penal'],'violencia-genero':JSON.parse(read('leyes-ampliadas/violencia-genero.json'))};
const result=appendReviewedCandidates(buildBanks(units,laws,rules),units,extraLaws,extraRules,read('app.js'),JSON.parse(read('constitution.json')),ceSelection);
const banks=result.banks;
console.log('Shared questions excluded because of duplicate stem or unresolved reference:',result.skipped.length);

const data="// Generated by scripts/build-nacional-bank.cjs; do not edit.\n"+'const nacionalBanks = '+JSON.stringify(banks)+';\n';
const target=path.join(root,'policia-nacional','bank.js');
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(target,'utf8'),data,'Regenerate National question bank');
else fs.writeFileSync(target,data);
console.log('National shared bank:',banks.map(b=>[b.topic,b.questions.length]));
