const {test,expect}=require('@playwright/test');
const audit=require('../docs/regional_hiroshima_review.json');
test('22 reviewed records, existing name-search and vicinity policy join live landmark data',async({page,context})=>{
 await page.goto('http://127.0.0.1:8765/');
 await page.waitForFunction(()=>window.MICHI_APP_BUILD==='17'&&!!navigator.serviceWorker.controller&&!document.body.classList.contains('pwa-starting'));
 const data=await page.evaluate(()=>({
  all:APP_DATA.landmarks.length,
  meta:APP_DATA.meta.spots,
  standard:APP_DATA.meta.standard,detour:APP_DATA.meta.detour,
  seasons:APP_DATA.landmarks.filter(p=>p.regionLocal).map(p=>[p.id,seasonMatch(p,'春'),seasonMatch(p,'秋'),detourGenreMatch(p,'view')]),
  h:APP_DATA.landmarks.filter(p=>p.prefecture==='広島県').length,
  regional:APP_DATA.landmarks.filter(p=>p.regionLocal),
  candidates:detourAllSpots().filter(p=>p.regionLocal).map(p=>p.id),
  ids:new Set(APP_DATA.landmarks.map(p=>p.id)).size
 }));
 expect(audit.items).toHaveLength(22);expect(data.regional).toHaveLength(44);expect(data.h).toBe(132);expect(data.regional.filter(p=>p.prefecture==='山口県')).toHaveLength(8);expect(data.regional.filter(p=>p.prefecture==='岡山県')).toHaveLength(15);
 expect(data.all).toBe(3807);expect(data.meta).toBe(3807);expect(data.standard).toBe(1461);expect(data.detour).toBe(2346);
 expect(data.regional.filter(p=>p.level==='A')).toHaveLength(18);expect(data.regional.filter(p=>p.level==='B')).toHaveLength(26);
 for(const p of data.regional)expect(p.groupName).toBe(p.level==='A'?'定番スポット':'寄り道スポット');
 expect(data.seasons.find(p=>p[0]==='REG-HR-001')[2]).toBe(true);expect(data.seasons.find(p=>p[0]==='REG-HR-002')[1]).toBe(true);expect(data.seasons.find(p=>p[0]==='REG-HR-016')[3]).toBe(true);expect(data.ids).toBe(data.all);
 expect(data.regional.filter(p=>p.arrivalPrecision==='official_site')).toHaveLength(5);
 expect(data.regional.find(p=>p.id==='REG-HR-017').lat).toBe(34.166945);
 expect(data.candidates.sort()).toEqual(data.regional.map(p=>p.id).sort());
 for(const p of audit.items.filter(p=>p.gacha.includes('除外'))){expect(data.regional.some(q=>q.id===p.id)).toBe(false);expect(p.lat).toBeNull();}
 for(const p of data.regional){expect(p.navMode).toBe('name');expect(p.navQuery).toContain(p.prefecture);expect(p.lat).toBeGreaterThan(33);expect(p.lng).toBeGreaterThan(130);expect(p.sourceUrl).toMatch(/^https:/);expect(p.accessSourceUrl).toMatch(/^https:/);}
 const v=await page.evaluate(()=>{const p=APP_DATA.landmarks.find(p=>p.name==='常清滝');return {gpx:BNavGPX.build({lat:34.4,lng:132.4},[p],'試験'),target:navTarget(p),access:p.access};});
 expect(v.gpx).toContain('lat="34.8633905" lon="132.7249602"');expect(v.target).toBe('広島県 三次市 常清滝');expect(v.access).toContain('15分');
 await page.evaluate(()=>{showView('nearby');setOrigin('nearby',34.4,132.5,'試験');document.getElementById('nearbyDistFree').value='5';document.getElementById('nearbyType').value='B';runNearby();});
 expect(await page.evaluate(()=>window._nearby.list.some(p=>p.name==='水分峡森林公園'))).toBe(true);
 await context.setOffline(true);await page.reload();await page.waitForFunction(()=>window.MICHI_APP_BUILD==='17'&&!document.body.classList.contains('pwa-starting'));
 expect(await page.evaluate(()=>APP_DATA.landmarks.filter(p=>p.regionLocal).length)).toBe(44);
 await context.setOffline(false);
});
