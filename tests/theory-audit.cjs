// Runtime inventory and structural audit of the full theoretical bank.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const url = process.env.TEST_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage();
    await page.goto(url);
    await page.getByText('Tu jornada de estudio', {exact:true}).waitFor();
    const report = await page.evaluate(() => {
      const norm = s => String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
      const stems = new Map(), invalid = [], duplicateOptions = [], noSpecificReference = [], unknownScope = [];
      const position = () => [0,0,0];
      const answers = position(), literalAnswers = position(), otherAnswers = position();
      const owners = questions.map(() => []);
      const byUnit = moduleQuestionIds.map((ids,i) => {
        for (const id of ids) {
          if (!Number.isInteger(id) || id < 0 || id >= questions.length) throw Error('Invalid module question ID: '+id);
          owners[id].push(i);
        }
        return {id:i,title:legalModules[i].title,source:legalModules[i].source||null,kind:legalModules[i].kind||'standard',count:ids.length,questionIds:ids.slice()};
      });
      const byTopic = syllabusGuide.map((title,i) => {
        const ids = topicPracticeIds(i);
        return {id:i+1,title,count:ids.length,literal:ids.filter(isLiteralReviewQuestion).length,questionIds:ids};
      });
      const scopes = {common:0,madrid:0,reference:0};
      const inventory = questions.map((q,id) => {
        const valid = Array.isArray(q) && q.length===4 &&
          typeof q[0]==='string' && q[0].trim() &&
          Array.isArray(q[1]) && q[1].length===3 &&
          q[1].every(x=>typeof x==='string' && x.trim()) &&
          Number.isInteger(q[2]) && q[2]>=0 && q[2]<3 &&
          typeof q[3]==='string' && q[3].trim();
        if (!valid) {invalid.push(id);return {id,status:'invalid'};}
        const key=norm(q[0]);
        if (!stems.has(key)) stems.set(key,[]);
        stems.get(key).push(id);
        const flags=[];
        if(new Set(q[1].map(norm)).size!==3 || q[1].some(x=>!norm(x))) {duplicateOptions.push(id);flags.push('equivalent-options');}
        // A triage heuristic, not a judgment of validity: some non-legal questions do not need articles.
        if(!/\b(?:arts?\.?|art[ií]culos?|bases?|disposici[oó]n)\s*\d/i.test(q[3])) {noSpecificReference.push(id);flags.push('reference-to-review');}
        const scope=municipalQuestionScopes[id];
        if(Object.prototype.hasOwnProperty.call(scopes,scope))scopes[scope]++;else unknownScope.push(id);
        const literal=isLiteralReviewQuestion(id);
        answers[q[2]]++;(literal?literalAnswers:otherAnswers)[q[2]]++;
        return {id,stem:q[0],options:q[1],correctIndex:q[2],referenceAndExplanation:q[3],scope,literal,unitIds:owners[id],flags,legalReview:'pending',pedagogicalReview:'pending'};
      });
      const duplicateStems=[...stems.values()].filter(ids=>ids.length>1);
      const multiUnitQuestions=owners.flatMap((ids,i)=>ids.length>1?[i]:[]);
      const notMappedToTopic=inventory.filter(q=>!byTopic.some(t=>t.questionIds.includes(q.id))).map(q=>q.id);
      return {version:APP_VERSION,build:APP_BUILD,total:questions.length,units:legalModules.length,topics:syllabusGuide.length,answers,literalAnswers,otherAnswers,scopes,invalid,duplicateOptions,duplicateStems,unknownScope,multiUnitQuestions,noSpecificReference,notMappedToTopic,byTopic,byUnit,inventory,limitations:['Structural checks do not certify legal correctness, legal currency or pedagogical quality.','Reference and topic flags require human review.','Exact normalized duplicates only; semantic duplicates are not certified absent.']};
    });
    const documentaryReviewedIds=[6,7,8,9,15,24,38,39,40,41,42,43,44,45,46,47,48,51,52,53,54,56,291,295,407,409,436,437,439,462,463,466,472,632,633,634,638,639,640,644,645,646,701,702,703];
    report.referenceReview={scope:'Initial 45 flagged references; documentary review only',reviewedIds:documentaryReviewedIds,unreviewedHeuristicFlags:report.noSpecificReference.filter(id=>!documentaryReviewedIds.includes(id))};
    fs.writeFileSync('theory-audit-report.json',JSON.stringify(report,null,2));
    assert.equal(report.referenceReview.reviewedIds.length,45);
    assert.equal(report.referenceReview.unreviewedHeuristicFlags.length,0);
    const {inventory,byUnit,byTopic,...summary}=report;
    console.log(JSON.stringify({...summary,byTopic:byTopic.map(({questionIds,...t})=>t)},null,2));
    assert.equal(report.total,3000);
    assert.equal(report.units,196);
    assert.equal(report.topics,40);
    for(const key of ['invalid','duplicateOptions','duplicateStems','unknownScope','multiUnitQuestions'])assert.equal(report[key].length,0,key);
    assert.equal(report.answers.reduce((a,b)=>a+b,0),report.total);
    assert.equal(report.literalAnswers.reduce((a,b)=>a+b,0),759);
    assert.equal(Object.values(report.scopes).reduce((a,b)=>a+b,0),report.total);
    assert.ok(report.byTopic.every(x=>x.count>0),'Empty topic');
    const reviewedIds=[6,7,8,9,15,38,39,40,41,42,43,44,45,46,47,48];
    assert.ok(reviewedIds.every(id=>!report.noSpecificReference.includes(id)),'Reviewed legal references must identify articles');
    assert.equal(report.inventory[24].referenceAndExplanation,"DGT, «Qué hacer ante un accidente de tráfico»: proteger el lugar y la propia seguridad, avisar al 112 y socorrer según los conocimientos y las condiciones de seguridad.");
    assert.deepEqual(report.notMappedToTopic,Array.from({length:17},(_,i)=>49+i),'Only recruitment-format IDs are intentionally not mapped');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
