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
   assert.match(css,new RegExp(asset.replace('.', '\\.')+'\\?v=\\d+'),asset);
   assert.ok(sw.includes('"./'+asset+'?v="+VERSION'),asset);
   const b=fs.readFileSync(path.join(dir,asset));
   const sha=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
   assert.equal(hashes[asset],sha,asset);
   assert.equal(b.toString('ascii',0,4),'RIFF');
   assert.equal(b.toString('ascii',8,12),'WEBP');
 }
});
test('PWA build markers agree and previous menu functionality remains',()=>{
 const version=JSON.parse(read('data/version.json')).appVersion;
 assert.ok(html.includes('data-app-build="'+version+'"'));
 assert.ok(sw.includes('const VERSION = "'+version+'"'));
 assert.ok(read('app.js').includes('window.MICHI_APP_BUILD="'+version+'"'));
 assert.ok(read('pwa.js').includes('PWA_APP_VERSION = "'+version+'"'));
 for(const name of ['trip-card.js','land-distance.js','mission-gacha.js'])assert.ok(read(name).includes('const BUILD="'+version+'"'));
 assert.ok(read('detour-enhancements.js').includes('DETOUR_IMPORT_BUILD = "'+version+'"'));
 assert.ok(Number(version)>=20);
});
