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
 const point={id:'p1',name:'目的地A',lat:34.4,lng:132.5,prefecture:'広島県',municipality:'広島市',level:'A',featureCategory:'park',category:'桜公園'};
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
 vm.runInContext(source.replace(/\ninit\(\);\s*$/,''),sandbox);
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
test('select from either entry point, persist exact selection, and offer Google Maps without origin',()=>{
 const {run,element,views,sent,cache}=setup();
 run('openRideInterestPicker()');assert.equal(views.at(-1),'interest');assert.equal(element('interestRidePickerBanner').hidden,false);
 run('closeInterestView()');assert.equal(views.at(-1),'ride');
 run('sendInterestToRide("p1","定番スポット")');
 assert.equal(views.at(-1),'ride');assert.equal(element('rideMood').value,'interest');
 assert.equal(element('rideInterestName').textContent,'目的地A');
 assert.equal(element('rideDistanceSection').hidden,true);assert.equal(element('rideDirectionSection').hidden,true);
 assert.equal(sent.length,1);
 assert.equal(sent[0][1][0].id,'p1');
 assert.match(element('rideResult').innerHTML,/グーグルマップに送る/);
 const saved=JSON.parse(cache.get('michinotochu_ride_style_v1'));
 assert.equal(saved.interestDestination.id,'p1');
 run('rideInterestDestination=null;rideRestoreSelection();syncRideInterestUI()');
 assert.equal(element('rideInterestName').textContent,'目的地A');
});

test('fixed destination is immediately handed off with no land or distance check',async()=>{
 const {run,element,requests,sent,sandbox}=setup();
 sandbox.SugorokuLandUI.prepare=()=>{throw Error('must not check land')};
 await run('origins.ride={lat:34.1,lng:132.1,label:"出発地"};sendInterestToRide("p1","定番スポット")');
 assert.equal(requests.length,0);
 assert.equal(sent[0][0],'ride');assert.equal(sent[0][1][0].id,'p1');assert.equal(sent[0][3],null);
 const result=element('rideResult').innerHTML;
 for(const term of ['目的地A','グーグルマップに送る','B_Naviに送る','GPXを保存','寄り道しよう','origin=34.1,132.1','destination=34.4%2C132.5'])assert.ok(result.includes(term),term);
 assert.doesNotMatch(result,/別の場所|avoid=|推定走行距離/);
 assert.equal(element('rideRunButton').hidden,true);
});
test('Google can open without origin, and setting origin later enables B_Navi and GPX without search',()=>{
 const {run,element,requests,sent}=setup();
 run('sendInterestToRide("p1","定番スポット")');
 assert.match(element('rideResult').innerHTML,/destination=34.4%2C132.5/);
 assert.doesNotMatch(element('rideResult').innerHTML,/origin=/);
 assert.match(element('rideResult').innerHTML,/スタート地点を設定してください/);
 run('setOrigin("ride",34.1,132.1,"出発地")');
 assert.match(element('rideResult').innerHTML,/sendRouteToBNavi/);
 assert.match(element('rideResult').innerHTML,/saveRouteGpx/);
 assert.equal(requests.length,0);assert.equal(sent.length,1);
});
test('switching back to other mood restores search controls',()=>{
 const {run,element}=setup();
 run('sendInterestToRide("p1","定番スポット");document.getElementById("rideMood").value="random";invalidateRideResult();syncRideInterestUI()');
 assert.equal(element('rideDistanceSection').hidden,false);
 assert.equal(element('rideDirectionSection').hidden,false);
 assert.equal(element('rideRunButton').hidden,false);
 assert.doesNotMatch(element('rideResult').textContent,/ナビへ送る/);
});
test('Google and B_Navi transmit ordered itinerary without routing preferences',async()=>{
 const {run,sandbox}=setup();
 const clipboard=[];
 sandbox.navigator={clipboard:{writeText:async xml=>clipboard.push(xml)}};
 vm.runInContext(fs.readFileSync(path.join(dir,'gpx-export.js'),'utf8'),sandbox);
 const url=new URL(run('googleRoute({lat:34,lng:132},[{name:"経由1",lat:34.1,lng:132.1,navMode:"coord"},{name:"経由2",lat:34.2,lng:132.2,navMode:"coord"},{name:"ゴール",lat:34.4,lng:132.5,navMode:"coord"}])'));
 assert.equal(url.searchParams.get('origin'),'34,132');
 assert.equal(url.searchParams.get('waypoints'),'34.1,132.1|34.2,132.2');
 assert.equal(url.searchParams.get('destination'),'34.4,132.5');
 assert.equal(url.searchParams.has('avoid'),false);assert.equal(url.searchParams.has('travelmode'),false);
 await run('sendRouteToBNavi(registerDetourContext({lat:34,lng:132,label:"出発地"},[{name:"経由1",lat:34.1,lng:132.1},{name:"経由2",lat:34.2,lng:132.2},{name:"ゴール",lat:34.4,lng:132.5}]))');
 assert.equal(clipboard.length,1);
 assert.deepEqual([...clipboard[0].matchAll(/<rtept[^>]+><name>(.*?)<\/name>/g)].map(m=>m[1]),['出発地','経由1','経由2','ゴール']);
 assert.doesNotMatch(clipboard[0],/<trkpt|vehicle|125cc/);
});
test('all four distance-driven menus choose locations without land or vehicle dependencies',async()=>{
 const {run,element,sandbox,requests,sent}=setup();
 vm.runInContext(fs.readFileSync(path.join(dir,'budget-sugoroku.js'),'utf8'),sandbox);
 vm.runInContext(fs.readFileSync(path.join(dir,'sugoroku-route.js'),'utf8'),sandbox);
 sandbox.SugorokuLandUI.prepare=()=>{throw Error('land engine must not run')};
 for(const [id,value] of Object.entries({sugRadius:'100',sugCount:'1',destDist:'30',destTol:'30',destMood:'なんでも',rideDistance:'40',rideDirection:'north',rideMood:'road',seasonSelect:'春',seasonRadius:'100'}))element(id).value=value;
 run('for (const k of ["sug","dest","ride","season"])origins[k]={lat:34.1,lng:132.5,label:"出発地"};');
 await run('runSugoroku()');await run('runDestination()');await run('runRideStyle()');await run('runSeason()');
 for(const id of ['sugResult','destResult','rideResult','seasonResult']){
  const output=element(id).innerHTML;
  assert.match(output,/グーグルマップに送る/,id);
  assert.match(output,/B_Naviに送る/,id);
  assert.doesNotMatch(output,/推定走行距離|確認できません|失敗/,id);
 }
 assert.equal(requests.length,0);
 assert.equal(sent[0][3],null);
 assert.equal(sent[1][3],null);
});
test('no active menu contains a vehicle selector or loads land routing modules',()=>{
 assert.doesNotMatch(html,/id="(?:sug|dest|ride|season)Vehicle"|排気量|src="(?:land-distance|land-lookup|sugoroku-land-ui|distance-gacha)\.js/);
 assert.doesNotMatch(source,/chooseGoogleRouteVehicle|SugorokuLandUI\.prepare|LandDistance\.km|DistanceGacha\.(?:band|within)|125cc|250cc|avoid=highways/);
});
