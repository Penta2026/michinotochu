const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'../style.css'),'utf8');
test('home artwork has a contrasting external frame without changing layout or keyboard focus',()=>{
 const rules=[...css.matchAll(/\.home-sprite\s*\{([^}]+)\}/g)].map(x=>x[1]);
 const frame=rules.find(r=>r.includes('0 0 0 2px #fff'));
 assert.ok(frame);
 assert.match(frame,/box-shadow:0 0 0 2px #fff,0 0 0 3px #38566b,0 5px 10px #173a4f50/);
 assert.match(frame,/aspect-ratio:3\/1!important/);
 assert.doesNotMatch(frame,/\bborder\s*:/);
 assert.match(css,/\.home-img-button:focus-visible[^}]*outline:4px solid/);
 assert.equal(rules.slice(rules.indexOf(frame)+1).some(r=>r.includes('box-shadow:')),false);
});
