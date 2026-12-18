const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const dir=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const source=fs.readFileSync(path.join(dir,'app.js'),'utf8');
function setup(){
 const els=new Map(),cache=new Map(),alerts=[],sent=[],requests=[],views=[];
 const element=id=>{if(!els.has(id))els.set(id,{id,value:'',hidden:false,textContent:'',innerHTML:'',className:'',classList:{toggle(){},add(){},remove(){}},addEventListener(){}});return els.get(id)};
 const point={id:'p1',name:'目的地A',lat:34.4,lng:132.5,prefecture:'広島県',municipality:'広島市',level:'A',featureCategory:'park'};
 const other={...point,id:'p2',name:'別の場所',lat:35,lng:133};
 const road={id:'r1',name:'道の駅',lat:34.5,lng:132.5,prefecture:'広島県'};
 const cafe={id:'c1',name:'カフェ',lat:34.6,lng:132.5,prefecture:'広島県',publish:true};
 const sandbox={console,document:{getElementById:element,querySelectorAll:()=>[],addEventListener(){}},
   localStorage:{getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)},
   APP_DATA:{roads:[road],landmarks:[point,other],meta:{}},RIDERS_CAFES:[cafe],
   alert:x=>alerts.push(x),scrollTo(){},setTimeout,clearTimeout,
   LandDistance:{km:()=>25},SugorokuLandUI:{prepare:async(origin,points,target)=>{requests.push({origin,points,target});return {estimate:(a,b,opts)=>{requests.push({a,b,opts});return {km:36}}}}},
   sent,views
 };
 sandbox.window=sandbox;sandbox.globalThis=sandbox;
 vm.createContext(sandbox);
 vm.runInContext(source.replace('}}),init();','}});'),sandbox);
 // Use actual route/result rendering. Only modal and view navigation are replaced with a test harness.
 vm.runInContext('showView=function(view){views.push(view)};closeModal=function(){};setCurrentDestination=function(...args){sent.push(args)};',sandbox);
 for(const [id,v] of Object.entries({rideMood:'random',rideDistance:'10',rideDirection:'west',rideVehicle:'125',interestPref:'広島県',interestType:'all',interestFeature:''}))element(id).value=v;
 const run=code=>vm.runInContext(code,sandbox);
 return {run,element,sandbox,alerts,sent,requests,views,cache};
}
test('the interest option is in ride only and catalog has a return control',()=>{
 const ride=html.slice(html.indexOf('<section id="ride"'),html.indexOf('<section id="season"'));
 assert.match(ride,/<option value="interest">🗾 気になる場所/);
 assert.match(ride,/data-values="[^"]*,interest"/);
 assert.match(ride,/id="rideInterestSelection"/);
 assert.equal((html.match(/<option value="interest">/g)||[]).length,1);
 assert.match(html,/id="interestRidePickerBanner"/);
});
test('catalog list and detail both offer the handoff; all destination types supported',()=>{
 const {run,element}=setup();
 run('runInterest()');
 assert.match(element('interestResult').innerHTML,/今日の走り方へ送る/);
 assert.match(element('interestResult').innerHTML,/data-spot-id="p1"/);
 run('modal=function(html){document.getElementById("modalBody").innerHTML=html};showInterestDetailById("p1","定番スポット")');
 assert.match(element('modalBody').innerHTML,/今日の走り方へ送る/);
 assert.equal(run('resolveRideInterest("r1","道の駅").name'),'道の駅');
 assert.equal(run('resolveRideInterest("c1","ライダーズカフェ").name'),'カフェ');
 assert.equal(run('resolveRideInterest("p1","寄り道スポット")'),null);
});
test('select from either entry point, persist exact selection, and wait when origin missing',()=>{
 const {run,element,views,sent,cache}=setup();
 run('openRideInterestPicker()');assert.equal(views.at(-1),'interest');assert.equal(element('interestRidePickerBanner').hidden,false);
 run('closeInterestView()');assert.equal(views.at(-1),'ride');
 run('sendInterestToRide("p1","定番スポット")');
 assert.equal(views.at(-1),'ride');assert.equal(element('rideMood').value,'interest');
 assert.equal(element('rideInterestName').textContent,'目的地A');
 assert.equal(element('rideDistanceSection').hidden,true);assert.equal(element('rideDirectionSection').hidden,true);
 assert.equal(sent.length,0);
 const saved=JSON.parse(cache.get('michinotochu_ride_style_v1'));
 assert.equal(saved.interestDestination.id,'p1');
 run('rideInterestDestination=null;rideRestoreSelection();syncRideInterestUI()');
 assert.equal(element('rideInterestName').textContent,'目的地A');
});
test('known origin generates only selected route and allows GPX, maps, detours, B_Navi',async()=>{
 const {run,element,requests,sent}=setup();
 await run('origins.ride={lat:34.1,lng:132.1,label:"出発地"};sendInterestToRide("p1","定番スポット")');
 assert.equal(requests.length,2);assert.equal(requests[0].points.length,1);assert.equal(requests[0].points[0].id,'p1');
 assert.equal(requests[1].opts.vehicle,'125');
 assert.equal(sent[0][0],'ride');assert.equal(sent[0][1][0].id,'p1');assert.equal(sent[0][3],36);
 const result=element('rideResult').innerHTML;
 for(const term of ['目的地A','36.0km','B_Naviに送る','GPXを保存','寄り道しよう','avoid=highways%2Ctolls'])assert.ok(result.includes(term),term);
 assert.doesNotMatch(result,/別の場所/);
});
test('unusable route does not substitute another destination or enable route export',async()=>{
 const {run,element,sandbox,sent}=setup();
 sandbox.SugorokuLandUI.prepare=async()=>({estimate:()=>null});
 await run('origins.ride={lat:34.1,lng:132.1,label:"出発地"};sendInterestToRide("p1","定番スポット")');
 assert.match(element('rideResult').innerHTML,/確認できません/);
 assert.doesNotMatch(element('rideResult').innerHTML,/B_Naviに送る|GPXを保存/);
 assert.equal(sent.length,0);
});
test('stale fixed-route request cannot override a new mood selection',async()=>{
 const {run,element,sandbox,sent}=setup();
 let release;sandbox.SugorokuLandUI.prepare=()=>new Promise(r=>release=r);
 const pending=run('origins.ride={lat:34.1,lng:132.1,label:"出発地"};sendInterestToRide("p1","定番スポット")');
 run('document.getElementById("rideMood").value="random";invalidateRideResult();syncRideInterestUI()');
 release({estimate:()=>({km:36})});await pending;
 assert.equal(sent.length,0);assert.equal(element('rideDistanceSection').hidden,false);
 assert.equal(element('rideDirectionSection').hidden,false);
});
