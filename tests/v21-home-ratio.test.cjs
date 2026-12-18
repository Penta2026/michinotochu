const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
test('home artwork retains 3:1 ratio through desktop and all responsive overrides',()=>{
 const rules=[...css.matchAll(/\.home-sprite\s*\{([^}]+)\}/g)].map(x=>x[1]);
 assert.ok(rules.length>=4);
 const ratio=rules.flatMap(r=>[...r.matchAll(/aspect-ratio\s*:\s*([^;!]+)/g)].map(m=>m[1].replace(/\s/g,'')));
 assert.ok(ratio.length>=2);
 assert.ok(ratio.every(v=>v==='3/1'),ratio.join(','));
 assert.ok(rules.some(r=>/aspect-ratio\s*:\s*3\s*\/\s*1\s*!important/.test(r)&&/background-size\s*:\s*contain\s*!important/.test(r)&&/height\s*:\s*auto\s*!important/.test(r)));
 assert.ok(!rules.some(r=>/background-size\s*:\s*100%\s+100%/.test(r)));
 assert.match(css,/@media\(max-width:600px\)\s*\{\s*\.home-image-grid\s*\{\s*grid-template-columns:1fr\s*!important/);
});
