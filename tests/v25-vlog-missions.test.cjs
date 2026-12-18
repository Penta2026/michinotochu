const {test}=require('node:test');
const assert=require('node:assert/strict');
const gacha=require('../mission-gacha.js');
test('all 14 approved new missions appear only when Vlog is enabled and can be drawn',()=>{
 const additions=gacha.VIDEO.slice(16);
 assert.equal(additions.length,14);
 assert.equal(gacha.VIDEO.length,30);
 for(const [i,mission] of additions.entries()){
  assert.ok(!gacha.pool(false).includes(mission));
  assert.equal(gacha.draw(true,()=> (46+i+.5)/60),mission);
 }
 assert.match(additions[1],/同行者が選んだ商品の値段を当てろ！.*外れたらお買い上げ/);
 assert.match(additions[11],/5・7・5/);
 assert.doesNotMatch(additions.join(' '),/RPG|必殺技/);
});
test('previous video missions are still restored after updating',()=>{
 const old=gacha.VIDEO[15];
 assert.deepEqual(gacha.restore({getItem:()=>JSON.stringify({video:true,mission:old})}),{video:true,mission:old});
});
