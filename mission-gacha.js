/* Travel mission gacha within road-station sugoroku. No route, GPS or camera access. */
(function(root){"use strict";
const BUILD="27";
const BASE=Object.freeze([
  "その土地っぽいお菓子を1つ探す",
  "1000円以内で一番気になったものを選ぶ",
  "コーヒーかお茶を1杯飲む",
  "道の駅の看板とバイクを撮る",
  "「誰が買うんだこれ」と思う商品を探す",
  "地元野菜を1つ見つける",
  "変わった飲み物を1つ探す",
  "この駅で一番いい景色を撮る",
  "500円以内で旅の記念になりそうなものを探す",
  "何も買わずに、この駅の良いところを1つ見つける",
  "ご当地キャラを探す",
  "パン・饅頭・団子のどれかを探す",
  "地元産と書かれた商品を3つ見つける",
  "初めて見る食べ物を1つ探す",
  "ご当地ソフト・アイスを探す",
  "その地域らしい調味料を1つ探す",
  "一番高そうなお土産を探す",
  "一番小さいお土産を探す",
  "面白い商品名を1つ見つける",
  "方言や地名が入った商品を探す",
  "道の駅から見える山・海・川のどれかを撮る",
  "「この場所っぽいな」と思う風景を1枚撮る",
  "建物や看板で気になるデザインを1つ見つける",
  "バイク以外の旅人っぽい乗り物を1台見つける",
  "駐車場で一番遠くから来てそうなナンバーを探す",
  "次回来たら食べてみたいものを1つ決める",
  "その駅でおすすめされている観光地を1つ見つける",
  "駅の掲示板やパンフレットから知らなかった場所を1つ見つける",
  "「今日ここに来てよかった」と思えるものを1つ見つける",
  "何もしないで5分だけ休憩する"
]);
const VIDEO=Object.freeze([
  "道の駅の15秒CMを作れ！",
  "500円以内で一番謎な土産を選べ！(メンバーがいるときは誰が一番謎か決める)",
  "道の駅に勝手に二つ名をつけろ！",
  "映画のワンシーンみたいな写真を撮れ！",
  "旅の記念になる、最高にくだらない写真を撮れ！",
  "目についた商品を一つ選び、勝手に壮大な物語を作れ！",
  "同行者と同じ場所を撮影し、どちらが魅力的か勝負！",
  "一番強そうな名前の商品を探せ！",
  "ここで一番「昭和」を感じるものを探せ！",
  "ここで一番「平成」を感じるものを探せ！",
  "ここで一番「令和」を感じるものを探せ！",
  "3カットだけで、この駅の魅力を伝えろ！",
  "駅で一番かわいいものを探せ！",
  "道の駅を漢字一文字で表せ！",
  "駅で一番いい音を録音せよ！",
  "今日の旅の名言を一つ残せ！",
  "予算500円で最高の贅沢を演出せよ！",
  "同行者が選んだ商品の値段を当てろ！（外れたらお買い上げ）",
  "道の駅の隠れた主役を探せ！",
  "普段なら絶対に選ばない商品を紹介せよ！",
  "道の駅の風景で架空の映画のタイトルを考えろ！",
  "今日の旅を無駄に感動的なナレーションで締めくくれ！",
  "見た目だけで味が想像できない食べ物を探せ！",
  "一番売れる気がしない商品を、全力で宣伝せよ！",
  "同行者のイメージにぴったりな商品を選べ！（ソロなら自分）",
  "目についた商品を使って、即興でキャッチコピーを作れ！",
  "道の駅で一番ツッコミを入れたくなるものを探せ！",
  "今日の旅を5・7・5の川柳で締めくくれ！",
  "同行者が選びそうなお土産を予想し、答え合わせせよ！（ソロなら自分へのお土産を店員さんに聞く）",
  "商品名だけを見て、一番食べてみたくなったものを選べ！"
]);
const ALL=Object.freeze([...BASE,...VIDEO]);
const STORAGE_KEY="michinotochu.missionGacha.v1";
function pool(video=false){return video===true?ALL:BASE;}
function draw(video=false,random=Math.random){
  const choices=pool(video);
  return choices[Math.min(choices.length-1,Math.max(0,Math.floor(random()*choices.length)))];
}
function restore(storage){
  try{
    const x=JSON.parse(storage?.getItem(STORAGE_KEY)||"null");
    const video=x?.video===true;
    return {video,mission:pool(video).includes(x?.mission)?x.mission:null};
  }catch(_){return {video:false,mission:null};}
}
function bind(doc,{storage,reveal=()=>Promise.resolve(),random=Math.random}={}){
  const option=doc.getElementById("missionVideoOption"),count=doc.getElementById("missionPoolSize"),
    result=doc.getElementById("missionGachaResult"),button=doc.getElementById("missionGachaDraw");
  if(!option||!count||!result||!button||button.dataset.bound)return;
  button.dataset.bound="true";
  if(storage===undefined){try{storage=root.localStorage;}catch(_){storage=null;}}
  let state=restore(storage),busy=false;
  function save(){try{storage?.setItem(STORAGE_KEY,JSON.stringify(state));}catch(_){}}
  function render(){
    option.checked=state.video;
    count.textContent="抽選対象："+pool(state.video).length+"種類";
    result.replaceChildren();
    result.classList.toggle("empty",!state.mission);
    if(state.mission){
      const label=doc.createElement("div");label.className="mission-gacha-result-label";label.textContent="今回のミッション";
      const task=doc.createElement("p");task.className="mission-gacha-task";task.textContent=state.mission;
      result.append(label,task);
    }else result.textContent="ガチャを回して、旅のお題を決めよう！";
    button.textContent=state.mission?"🎲 もう一度引く":"🎲 ミッションを引く！";
  }
  option.addEventListener("change",()=>{
    if(busy){option.checked=state.video;return;}
    state={video:option.checked,mission:null};save();render();
  });
  button.addEventListener("click",async()=>{
    if(busy)return;
    busy=true;button.disabled=true;option.disabled=true;
    const video=state.video,mission=draw(video,random);
    try{await reveal(result);}catch(error){console.warn("ミッション抽選演出を省略します",error);}
    finally{
      state={video,mission};save();render();
      busy=false;button.disabled=false;option.disabled=false;
    }
  });
  render();
}
const api=Object.freeze({build:BUILD,BASE,VIDEO,pool,draw,restore,bind,STORAGE_KEY});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.MichiMissionGacha=api;
})(typeof window!=="undefined"?window:globalThis);
