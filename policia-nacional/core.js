// Pure edition-independent practice helpers; no DOM, no storage, no exam-specific rules.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.OpositorPractice=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  function grade(questions,answers){
    const states=questions.map((q,i)=>{
      const value=answers[i];
      if(value===null||value===undefined||value==='')return 'blank';
      const n=Number(value);
      if(!Number.isInteger(n)||n<0||n>=q[1].length)return 'blank';
      return n===q[2]?'correct':'incorrect';
    });
    return {states,correct:states.filter(x=>x==='correct').length,incorrect:states.filter(x=>x==='incorrect').length,blank:states.filter(x=>x==='blank').length};
  }
  function nextPending(items){return items.findIndex(x=>!x);}
  return Object.freeze({grade,nextPending});
});
