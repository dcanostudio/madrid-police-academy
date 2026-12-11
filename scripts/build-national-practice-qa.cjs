'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {catalog}=require('../edition-data/policia-nacional/draft-adapter.cjs');
const root=path.resolve(__dirname,'..');
const dir=path.join(root,'edition-data/policia-nacional/draft');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const readJSON=p=>JSON.parse(fs.readFileSync(path.join(dir,p),'utf8'));
const source=read('app.js'),originalHTML=read('index.html');
const cross=require('../core/national-crosswalk-r2.json');
const hash=crypto.createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0').update(source).digest('hex');
if(hash!==cross.sourceBlobs['app.js'])throw Error('Engine source changed; re-audit extraction');
function extractPractice(source){
 const sections=[["const esc=","const STORAGE_KEY="],["function localStudyDate(","function dailyPerformanceHTML("],["function focusedMenu(","function plannerPage("],["function answerState(","function selectedExamOption("],["const randInt=","function numberOptions("],["function syllabusPracticePage(","// Legacy practice crosswalk."],["function startTopicPractice(","function legalModuleMenu("]];
 const code=sections.map(([a,b])=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<=i||source.indexOf(a,i+1)!==-1)throw Error("Engine marker changed "+a);return source.slice(i,j)}).join("\n");
 function one(s,a,b){if(s.split(a).length!==2)throw Error("Unexpected engine text "+a);return s.replace(a,b)}
 return one(one(one(code,"Array.from({length:169},(_,i)=>ceQuestionStart+i)","Array.from({length:169},(_,i)=>ceQuestionStart+i).filter(isCommonQuestion)"),"Practicar por tema · 40 temas","Practicar por tema · 45 temas"),"Elige una materia del programa de referencia de Madrid capital. Las preguntas municipales no son automáticamente aplicables a otros municipios. Los temas pueden compartir preguntas y unidades. Se incluyen ejercicios constitucionales de estructura general y preguntas iniciales relacionadas; las cifras no equivalen a cobertura completa.","Elige una materia de Policía Nacional. Banco editorial en revisión; los temas sin preguntas todavía no tienen prácticas.");
}
function extractPsych(source){
 const sections=[["const psychModes=","const randInt="],["function numberOptions(","function safeStateParse("],["function psychChoiceHTML(","function psychExamMenu("],["// Ignore order of answer choices when detecting equivalent exercises.","function beginPsychExam("],["function psychExamResult(","function confirmPsychFinish("],["/* Additional original psychometric practice, preserving identifiers 0–24. */","/* v6.2: common legal content, stable legacy IDs. */"]];
 return sections.map(([a,b])=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<=i||source.indexOf(a,i+1)!==-1)throw Error("Psychometric extraction marker changed "+a);return source.slice(i,j)}).join("\n");
}
const parts=extractPractice(source)+'\n'+extractPsych(source);
const index=readJSON('index.json'),groups=fs.readdirSync(dir).filter(p=>/^tema-\d\d\.json$/.test(p)).map(readJSON);
const data=catalog(groups,{qa:true});
if(data.scopedTrainingIds().length!==1389||index.topics.length!==45||index.releaseAllowed!==false)throw Error('Draft integrity');
const jsJSON=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const selected=Object.fromEntries(data.scopedTrainingIds().map(i=>[i,data.questions[i]]));
const css=originalHTML.match(/<style>([\s\S]*?)<\/style>/)?.[1];
if(!css)throw Error('Original stylesheet missing');
const style=css.replace(/url\(\s*['"]?\.\/media\/[^)]+\)/g,'none')+'\n:root{--bg:#081c3c;--panel:#142e49;--accent:#a9d2ff} header:before{content:"OP";display:grid}header .emblem{display:none}.qa-notice{border:2px solid #b82130;padding:12px;margin:12px 0;color:#fff}.qa-notice p{margin:0}';
const bootstrap="const questions=Object.assign([], "+jsJSON(selected)+");\nconst syllabusGuide="+jsJSON(index.topics.map(t=>t.title))+";\nconst practiceMap="+jsJSON(index.topics.map(t=>data.topicPracticeIds(t.id-1)))+";\nconst ceQuestionStart=66;\nconst m=document.getElementById('m');\nlet s={scores:[],questionHistory:{},psyHistory:[]};let focusRun=null;\nfunction topicPracticeIds(i){return practiceMap[i]?.slice()||[]}\nfunction scopedTrainingIds(){return practiceMap.flat()}\nfunction isCommonQuestion(i){return !!questions[Number(i)]}\nfunction literalTrainingIds(){return scopedTrainingIds().filter(i=>questions[i][0].startsWith('Precisión normativa'))}\nfunction save(){document.getElementById('qa-progress').textContent=Object.values(s.questionHistory).reduce((a,q)=>a+q.attempts,0)+s.psyHistory.length+' respuestas en esta sesión de QA'}\nfunction correctionReferenceHTML(a){return '<p>'+esc(a[3])+'</p>'}\nfunction testMenu(){focusedMenu()}\n";
const qaUi="function psychQaMenu(){\n m.innerHTML='<article><h2>Psicotécnicos</h2><p>Entrenamiento original por aptitudes. No representa el formato oficial de la convocatoria Nacional.</p><label for=\"psy-mode\">Tipo de ejercicio</label><select id=\"psy-mode\"><option value=\"-1\">Variado</option>'+psychModes.map((label,i)=>'<option value=\"'+i+'\">'+esc(label)+'</option>').join('')+'</select><button class=\"primary\" onclick=\"psy()\">Nuevo ejercicio</button><div id=\"psy\"></div></article>';\n psy();\n}\n";
const html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Opositor Pro Policía Nacional · QA</title><style>'+style+'</style></head><body data-page="Test"><header><small>DCANOSTUDIO · QA INTERNA</small><h1>Opositor Pro</h1><span class="brand-subtitle">Policía Nacional</span><small id="qa-progress">0 respuestas en esta sesión de QA</small></header><main><aside class="qa-notice"><strong>Borrador editorial · No distribuir</strong><p>Prácticas internas. El progreso es temporal y las preguntas no están aprobadas.</p></aside><div class="qa-switch"><button onclick="focusedMenu()">Prácticas teóricas</button><button onclick="psychQaMenu()">Psicotécnicos</button></div><div id="m"></div></main><script>'+bootstrap+'\n'+parts+'\n'+qaUi+'\nfocusedMenu();</script></body></html>';
const out=process.argv[2];if(!out||process.argv.length!==3)throw Error('Usage: node scripts/build-national-practice-qa.cjs <new-html-file>');
fs.writeFileSync(path.resolve(out),html,{flag:'wx'});
console.log('Internal practice QA generated from original engine; 45 topics / 1389 editorial candidates; 40 original psychometric types; no manifest, persistence or service worker');
