const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const source=read('app.js'),html=read('index.html');
function setup(){
 const els=new Map(),storage=new Map();
 function element(id){
  if(!els.has(id))els.set(id,{id,textContent:'',innerHTML:'',open:false,classList:{add(){},remove(){},toggle(){}},showModal(){this.open=true;},close(){this.open=false;},focus(){this.focused=true;}});
  return els.get(id);
 }
 const ctx={window:null,document:{getElementById:element,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},console};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source.replace(/\ninit\(\);\s*$/,''),ctx);
 const now='2026-12-18T01:00:00.000Z',record=(key,registered)=>({key,name:key,registered,lat:34,lng:132,starred:true,notes:[{text:'memo',at:now}],visits:[{at:now}],updatedAt:now});
 const key='michinotochu_trip_history_v1';
 const first=record('road:id:1',true),second=record('custom:2',false);
 storage.set(key,JSON.stringify({records:{[first.key]:first,[second.key]:second}}));
 const run=code=>vm.runInContext(code,ctx);
 run('renderTripHistory()');
 return {element,storage,key,run,first,second};
}
test('list and memo share the confirmation dialog, with explicit yes and no',()=>{
 assert.match(html,/<dialog id="tripDeleteConfirm"/);
 assert.match(html,/id="tripDeleteNo"[^>]*>いいえ<\/button>/);
 assert.match(html,/id="tripDeleteYes"[^>]*>はい<\/button>/);
 const {element,run}=setup();
 assert.equal((element('tripHistoryList').innerHTML.match(/class="danger trip-history-delete"/g)||[]).length,2);
 assert.match(element('tripHistoryList').innerHTML,/onclick="deleteTripRecord\(this.dataset.tripDeleteKey\)"/);
 run('openTripMemo("road:id:1")');
 assert.match(element('modalBody').innerHTML,/deleteTripRecord/);
});
test('cancel preserves all data; yes removes only the selected record and refreshes count',()=>{
 const {element,storage,key,run,second}=setup();
 const original=storage.get(key);
 run('deleteTripRecord("road:id:1")');
 assert.equal(storage.get(key),original);
 assert.equal(element('tripDeleteConfirm').open,true);
 assert.equal(element('tripDeleteNo').focused,true);
 element('tripDeleteNo').onclick();
 assert.equal(storage.get(key),original);
 run('deleteTripRecord("road:id:1")');
 element('tripDeleteYes').onclick();
 assert.deepEqual(JSON.parse(storage.get(key)),{records:{[second.key]:second}});
 assert.equal(element('tripHistoryCount').textContent,'1地点');
 run('deleteTripRecord("custom:2")');
 element('tripDeleteYes').onclick();
 assert.deepEqual(JSON.parse(storage.get(key)),{records:{}});
 assert.match(element('tripHistoryList').innerHTML,/まだ旅の記録はありません/);
 assert.equal(element('tripHistoryCount').textContent,'0地点');
});
test('saving failure leaves the dialog open and history unchanged',()=>{
 const {element,storage,key,run}=setup(),before=storage.get(key);
 run('deleteTripRecord("custom:2");localStorage.setItem=()=>{throw Error("storage unavailable")}');
 element('tripDeleteYes').onclick();
 assert.equal(storage.get(key),before);
 assert.equal(element('tripDeleteConfirm').open,true);
 assert.match(element('tripDeleteError').textContent,/削除できませんでした/);
});
