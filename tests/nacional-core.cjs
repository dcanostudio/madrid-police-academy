const assert=require('node:assert/strict');
const core=require('../policia-nacional/core.js');
const q=[['A',['x','y','z'],1,''],['B',['x','y','z'],0,''],['C',['x','y','z'],2,'']];
assert.deepEqual(core.grade(q,['1','2',null]),{states:['correct','incorrect','blank'],correct:1,incorrect:1,blank:1});
assert.equal(core.grade(q,['99','',undefined]).blank,3);
assert.equal(core.nextPending([true,false,true]),1);
assert.equal(core.nextPending([true,true]),-1);
console.log('Practice core checks passed');
