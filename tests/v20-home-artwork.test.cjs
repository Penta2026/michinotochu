const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const dir=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(dir,p),'utf8');
const css=read('style.css'),sw=read('service-worker.js'),html=read('index.html');
const hashes=JSON.parse(sw.match(/\/\* HASHES_BEGIN \*\/ (.*?) \/\* HASHES_END \*\//)[1]);
const names=['sugoroku','destination','detour','ride_style','season','interest','saved','history'];
test('eight visible home buttons use new WebP artwork and are precached',()=>{
 assert.equal((html.match(/class="home-img-button home-sprite /g)||[]).length,8);
 for(const name of names){
   const asset='assets/home/home_btn2_'+name+'.webp';
   assert.ok(css.includes(asset+'?v=20'),asset);
   assert.ok(sw.includes('"./'+asset+'?v="+VERSION'),asset);
   const b=fs.readFileSync(path.join(dir,asset));
   const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
   assert.equal(hashes[asset],sha,asset);
   assert.equal(b.toString('ascii',0,4),'RIFF');
   assert.equal(b.toString('ascii',8,12),'WEBP');
 }
});
test('PWA build markers agree and previous menu functionality remains',()=>{
 assert.match(html,/data-app-build="20"/);
 assert.match(sw,/const VERSION = "20"/);
 assert.match(read('app.js'),/window.MICHI_APP_BUILD="20"/);
 assert.match(read('pwa.js'),/PWA_APP_VERSION = "20"/);
 for(const name of ['trip-card.js','land-distance.js','mission-gacha.js'])assert.match(read(name),/const BUILD="20"/);
 assert.match(read('detour-enhancements.js'),/DETOUR_IMPORT_BUILD = "20"/);
 assert.equal(JSON.parse(read('data/version.json')).appVersion,'20');
});
