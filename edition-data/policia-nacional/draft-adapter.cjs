'use strict';
function catalog(groups,{qa=false}={}){
 const questions=[],byTopic=Array.from({length:45},()=>[]),ids=[],seen=new Set();
 if(!Array.isArray(groups))throw Error("Groups required");
 for(const group of groups){
  if(group.edition!=="policia-nacional"||!Number.isInteger(group.topic)||group.topic<1||group.topic>45||!Array.isArray(group.questions))throw Error("Invalid edition group");
  for(const q of group.questions){
   if(!Number.isInteger(q.sourceId)||q.sourceId<0||q.sourceId>=3000||q.id!=="op-municipal-"+q.sourceId||q.nationalTopic!==group.topic||seen.has(q.sourceId))throw Error("Invalid source ID");
   if(typeof q.stem!=="string"||!q.stem.trim()||!Array.isArray(q.options)||q.options.length!==3||!q.options.every(x=>typeof x==="string"&&x.trim())||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>2||typeof q.referenceAndExplanation!=="string"||!q.referenceAndExplanation.trim())throw Error("Invalid question");
   seen.add(q.sourceId);
   if(qa!==true&&(group.releaseAllowed!==true||q.status!=="approved"||q.legalReview!=="approved"||q.pedagogicalReview!=="approved"))continue;
   if(qa===true&&q.status!=="candidate"&&q.status!=="approved")continue;
   questions[q.sourceId]=[q.stem,q.options.slice(),q.correctIndex,q.referenceAndExplanation];
   byTopic[group.topic-1].push(q.sourceId);ids.push(q.sourceId);
  }
 }
 return {questions,topicPracticeIds:i=>byTopic[i]?.slice()||[],scopedTrainingIds:()=>ids.slice(),isCommonQuestion:id=>Number.isInteger(Number(id))&&questions[Number(id)]!==undefined};
}
module.exports={catalog};
