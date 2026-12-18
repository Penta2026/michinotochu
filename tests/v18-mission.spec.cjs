const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const gacha=require('../mission-gacha.js');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
test('mission gacha is nested in the sugoroku screen, not the home menu',()=>{
 const sug=html.slice(html.indexOf('<section id="sug"'),html.indexOf('<section id="dest"'));
 for(const id of ['sugMissionGacha','missionGachaDraw','missionGachaResult','missionVideoOption']) assert.ok(sug.includes('id="'+id+'"'));
 assert.doesNotMatch(html,/data-view="mission"|showView\('mission'\)|<section id="mission"|id="sugMission"/);
});
test('mission pools retain the 30 normal and 30 optional video missions',()=>{
 assert.equal(gacha.pool(false).length,30);
 assert.equal(gacha.pool(true).length,60);
 assert.equal(new Set(gacha.pool(true)).size,60);
 assert.equal(gacha.draw(false,()=>0),gacha.BASE[0]);
 assert.equal(gacha.draw(true,()=>.99999),gacha.VIDEO[29]);
});
test('sugoroku still draws navigation mission and not the normal mission',()=>{
 const run=app.slice(app.indexOf('async function runSugoroku'),app.indexOf('function resetResult'));
 assert.match(run,/drawNavigationMission\(\)/);
 assert.match(run,/navigationMissionCard\(navigationMission\)/);
 assert.match(run,/setCurrentDestination\("sug",points,navigationMission,budget.km\)/);
 assert.doesNotMatch(run,/travelMissionCard|sugMission|MichiMissionGacha/);
 const fn=app.match(/function drawNavigationMission\(value=Math.random\(\)\)\{[^}]*\}/)[0];
 const draw=Function(fn+';return drawNavigationMission')();
 assert.deepEqual([draw(0),draw(.4),draw(.8)],['normal','radar','none']);
});
test('draw UI independently persists mission and video selection, handles animation failure',async()=>{
 function elem(){return {dataset:{},checked:false,disabled:false,textContent:'',children:[],events:{},classList:{toggle(){}},addEventListener(k,fn){this.events[k]=fn;},replaceChildren(){this.children=[];},append(...els){this.children.push(...els);}}}
 function ui(){const els=Object.fromEntries(['missionVideoOption','missionPoolSize','missionGachaResult','missionGachaDraw'].map(k=>[k,elem()]));return {els,doc:{getElementById:k=>els[k],createElement:elem}}}
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const {els,doc}=ui(); let release; gacha.bind(doc,{storage,random:()=>.999,reveal:()=>new Promise(r=>release=r)});
 const {missionVideoOption:opt,missionPoolSize:count,missionGachaDraw:button,missionGachaResult:result}=els;
 assert.equal(count.textContent,'抽選対象：30種類');
 opt.checked=true;opt.events.change();assert.equal(count.textContent,'抽選対象：60種類');
 const drawing=button.events.click();assert.ok(button.disabled);assert.ok(opt.disabled);
 release();await drawing;assert.equal(result.children[1].textContent,gacha.VIDEO[29]);
 assert.equal(button.disabled,false);
 const again=ui();gacha.bind(again.doc,{storage});assert.ok(again.els.missionVideoOption.checked);
 assert.equal(again.els.missionGachaResult.children[1].textContent,gacha.VIDEO[29]);
 opt.checked=false;opt.events.change();assert.equal(gacha.restore(storage).mission,null);
 assert.equal(count.textContent,'抽選対象：30種類');
});
