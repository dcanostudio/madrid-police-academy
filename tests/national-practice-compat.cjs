'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {catalog}=require('../edition-data/policia-nacional/draft-adapter.cjs');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'edition-data/policia-nacional/draft');
const groups=fs.readdirSync(dir).filter(p=>/^tema-\d\d\.json$/.test(p)).map(p=>JSON.parse(fs.readFileSync(path.join(dir,p),'utf8')));
const data=catalog(groups,{qa:true});
assert.equal(data.scopedTrainingIds().length,1389);
assert.equal(data.topicPracticeIds(1).length,86);
assert.equal(catalog(groups).scopedTrainingIds().length,0,'Editorial draft cannot be used by default');
assert.throws(()=>catalog([groups[0],groups[0]],{qa:true}),/source ID/);
assert.throws(()=>catalog([{...groups[0],edition:'policia-local'}],{qa:true}),/edition/);
function engineParts(source){
 const sections=[["function questionNeedsReview(","function dailyPerformanceHTML("],["function focusShow(","function plannerPage("],["function startTopicPractice(","function legalModuleMenu("]];
 return sections.map(([a,b])=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<=i||source.indexOf(a,i+1)!==-1)throw Error("Unexpected engine structure: "+a);return source.slice(i,j)}).join("\n");
}
const original=fs.readFileSync(path.join(root,'app.js'),'utf8');
const parts=engineParts(original);
function harness(data){
 const m={innerHTML:''},feedback={innerHTML:''},s={scores:[],questionHistory:{}},calls=[];
 const context={...data,m,s,focusRun:null,esc:x=>String(x),shuffled:ids=>ids.slice(),localStudyDate:()=> 'qa-day',save:()=>calls.push('save'),document:{getElementById:()=>feedback},markAnswerOptions:()=>{},correctionReferenceHTML:q=>q[3]};
 vm.createContext(context);vm.runInContext(parts,context);
 return {context,m,s,feedback,calls,run:x=>vm.runInContext(x,context)};
}
const national=harness(data);
national.run('startTopicPractice(1)');
assert.equal(national.context.focusRun.ids.length,20);
assert.equal(national.context.focusRun.ids[0],0);
assert.match(national.m.innerHTML,/¿Dónde reside la soberanía nacional\?/);
const baseline=harness({questions:[data.questions[0]],topicPracticeIds:()=>[0],scopedTrainingIds:()=>[0],isCommonQuestion:i=>Number(i)===0});
baseline.run('startTopicPractice(0)');
assert.match(baseline.m.innerHTML,/¿Dónde reside la soberanía nacional\?/);
assert.deepEqual(national.context.questions[0],baseline.context.questions[0]);
national.run('focusAnswer(1)');
assert.equal(national.s.questionHistory[0].attempts,1);
assert.equal(national.s.questionHistory[0].correct,1);
assert.equal(national.s.questionHistory[0].streak,1);
assert.equal(national.s.dailyQuestions['qa-day'].correct,1);
assert.match(national.feedback.innerHTML,/Correcto/);
assert.match(national.feedback.innerHTML,/CE art\. 1\.2/);
national.run('focusAnswer(1)');assert.equal(national.s.questionHistory[0].attempts,1,'No duplicate attempts');
national.run('focusNext()');assert.equal(national.context.focusRun.at,1);
national.run('focusAnswer(1)');
assert.equal(national.s.questionHistory[1].correct,0);
assert.equal(national.s.questionHistory[1].streak,0);
assert.ok(national.run('adaptiveQuestionIds().includes(1)'));
assert.ok(!national.run('adaptiveQuestionIds().includes(0)'));
assert.ok(national.calls.length>=2);
console.log('Original Municipal practice functions: National draft tuples, topic sessions, feedback, answer locking, progress and adaptive review OK');
