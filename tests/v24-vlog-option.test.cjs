const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('video mission option has a smaller Vlog label without shrinking the tap target',()=>{
 assert.match(read('index.html'),/<label class="mission-video-option"><input type="checkbox" id="missionVideoOption"><span><strong>Vログ向けオプション<\/strong><small>写真・動画・創作向けの16種類を追加<\/small>/);
 const css=read('style.css');
 assert.match(css,/\.mission-video-option strong\{[^}]*font-size:14px/);
 assert.match(css,/\.mission-video-option small\{[^}]*font-size:12px/);
 assert.match(css,/\.mission-video-option\{[^}]*min-height:62px/);
});
