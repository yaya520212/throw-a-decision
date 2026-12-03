(function(root,factory){if(typeof module==='object')module.exports=factory(require('./coin-unlocks'),require('./coin-workshop'),require('./focus-store'));else root.HabitStore=factory(root.CoinUnlocks,root.CoinWorkshop,root.FocusStore);})(typeof globalThis!=='undefined'?globalThis:this,function(unlocks,workshop,focus){
'use strict';
const KEY='decision-coin-habits-v1',FACES=[
 "🍭(ᵔᵕᵔ˶)","づ♡ど","(⸝⸝>ᴗ(>ᴗ<⸝⸝)","( ˘▽˘)っ♨","(✧◡✧)","ദ്ദി˶•̀֊•́)✧",">ᴗoಣ","(ᐥᐜᐥ)♡︎ᐝ","๑>ᴗ<๑","⁎⁍̴̛ᴗ⁍̴̛⁎","(ᵔᵕᵔ)",
 "(=^･ω･^=)","(=^･ｪ･^=)","ฅ^•ﻌ•^ฅ","₍˄·͈༝·͈˄₎◞ ̑̑","▽･ᴥ･▽","U・ᴥ・U","ʕ•ᴥ•ʔ","૮₍ ˶ᵔ ᵕ ᵔ˶ ₎ა",
 "(*^▽^*)","(￣▽￣)／","(๑•̀ㅂ•́)و✧","╰(*°▽°*)╯","(≧∇≦)ﾉ","(*^ω^*)","(◍•ᴗ•◍)","(✿◠‿◠)","(o^▽^o)","٩(˃̶͈̀௰˂̶͈́)و","(つ✧ω✧)つ","(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧","(●'◡'●)","(｡･ω･｡)ﾉ♡",
 "(•ᴗ•)","(˘ᴗ˘)","(•̀ᴗ•́)","(๑•ᴗ•)","(≧ᴗ≦)","(｡•ω•｡)","(≧ω≦)","(＾▽＾)","(⌒‿⌒)","(˶ᵔᵕᵔ˶)","(◕‿◕)","(˃ᴗ˂)","(๑˃ᴗ˂)","(♡‿♡)"
];
const clone=x=>JSON.parse(JSON.stringify(x));
function money(n){n=Number(n);if(!Number.isFinite(n)||!Number.isSafeInteger(Math.round(n*100)))throw Error('请输入有效硬币数');return Math.round(n*100);}
// Integer decimal multiplication and long division keep half-up exact without BigInt runtime requirements.
function multiplyDigits(left,right){const a=String(left).split('').reverse().map(Number),b=String(right).split('').reverse().map(Number),out=Array(a.length+b.length).fill(0);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)out[i+j]+=a[i]*b[j];for(let i=0;i<out.length-1;i++){out[i+1]+=Math.floor(out[i]/10);out[i]%=10;}while(out.length>1&&!out[out.length-1])out.pop();return out.reverse().join('');}
function rewardCents(rate,durationMs,attention){attention=Number(attention);if(!Number.isInteger(attention)||attention<0||attention>100)throw Error('注意力需为0–100之间的整数百分比');if(!Number.isSafeInteger(durationMs)||durationMs<1)throw Error('请输入有效时长');const numerator=multiplyDigits(multiplyDigits(money(rate),durationMs),attention),denominator=360000000;let remainder=0,quotient='';for(const digit of numerator){const value=remainder*10+Number(digit);quotient+=Math.floor(value/denominator);remainder=value%denominator;}const result=Number(quotient)+(remainder*2>=denominator?1:0);if(!Number.isSafeInteger(result))throw Error('本轮硬币数超出可保存范围');return result;}
function displayFace(face){const old=['(๑•̀ㅂ•́)و','(｡･ω･｡)','(๑˃̵ᴗ˂̵)و','( ˘͈ ᵕ ˘͈ )','(ง •̀_•́)ง','(≧▽≦)'];const n=old.indexOf(face);return n<0?face:FACES[n];}
function middleOf(title){const text=String(title||'').trim();if(text.startsWith('像我这样')&&text.endsWith('的人'))return text.slice(4,-2).trim();if(text.startsWith('还记得你说，'))return text.slice(6).trim();if(text.startsWith('还记得你说'))return text.slice(5).trim();return text;}
function titleOf(middle,kind='task'){const body=middleOf(middle);return kind==='habit'?'还记得你说，'+body:'像我这样'+body+'的人';}
function dayKey(at){const d=new Date(at);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dailySummary(entries,at){const day=dayKey(at),reversed=new Set(entries.filter(e=>e.kind==='undo').map(e=>e.reverses)),out={earnedCents:0,spentCents:0,deductedCents:0,legacyPlusCents:0,legacyMinusCents:0};for(const e of entries){if(e.kind==='undo'||e.undone||reversed.has(e.id)||(e.kind==='expense'?(e.spentOn||dayKey(e.at)):dayKey(e.at))!==day)continue;if(['complete','taskClaim','bubbleReward'].includes(e.kind))out.earnedCents+=e.cents;else if(e.kind==='expense'){out.spentCents+=e.expenseCents;out.deductedCents-=e.cents;}else if(e.kind==='manual'){if(e.cents>0)out.legacyPlusCents+=e.cents;else out.legacyMinusCents-=e.cents;}}return out;}

function valid(s){if(!s||s.version!==1||!Array.isArray(s.items)||!Array.isArray(s.entries)||!Number.isSafeInteger(s.revision))throw Error('数据格式不完整');return s;}
function settlementTime(run,at){
 return run.status==='ready'||at>=run.deadline
  ? Math.floor(run.durationMs/2) : Math.floor(Math.max(0,at-run.startedAt)/60000)*60000;
}
function createStore(io){const now=io.now||Date.now;let state;function read(){try{const raw=io.read();if(raw===undefined||raw===null||raw==='')return null;return valid(typeof raw==='string'?JSON.parse(raw):clone(raw));}catch(e){throw Error('本机数据读取失败，请保留数据后重试：'+e.message);}}
state=read();if(!state){state={version:1,revision:0,seq:2,items:[{id:'seed-water',title:'像我这样记得喝水的人',kind:'habit',rate:1,minutes:25,domain:'健康',importance:2,face:FACES[0],image:'',createdAt:now(),order:0,pinned:false},{id:'seed-math',title:'像我这样认真写数学作业的人',kind:'task',rate:60,minutes:25,domain:'学习成长',importance:3,face:FACES[4],image:'',createdAt:now()+1,order:1,pinned:false}],entries:[],active:null,undoId:null,unlockedSkins:unlocks.FREE.slice(),selectedSkin:'royal'};try{io.write(clone(state));}catch(e){throw Error('本机保存失败，请检查存储空间后重试');}}
function id(s,p){return p+'-'+now()+'-'+(++s.seq);}
function balance(s){const cents=s.entries.reduce((a,e)=>a+e.cents,0);if(!Number.isSafeInteger(cents))throw Error('硬币数超出可保存范围');return cents;}
function sync(s){const before=JSON.stringify([s.unlockedSkins,s.selectedSkin,s.workshopUnlocked,s.wallpaperWorkshopUnlocked,Array.isArray(s.customCoins)]);if(s.customCoins===undefined)s.customCoins=[];if(!Array.isArray(s.customCoins))throw Error('自制币数据格式不完整，请保留数据后重试');const cents=balance(s);s.workshopUnlocked=s.workshopUnlocked===true||cents>=workshop.UNLOCK_BALANCE*100;s.wallpaperWorkshopUnlocked=s.wallpaperWorkshopUnlocked===true||cents>=1000;s.unlockedSkins=unlocks.resolve(cents,s.unlockedSkins).unlockedSkins;if(!s.unlockedSkins.includes(s.selectedSkin)&&!(s.workshopUnlocked&&s.customCoins.some(c=>c.id===s.selectedSkin)))s.selectedSkin='royal';return before!==JSON.stringify([s.unlockedSkins,s.selectedSkin,s.workshopUnlocked,s.wallpaperWorkshopUnlocked,Array.isArray(s.customCoins)]);}
if(sync(state)){try{io.write(clone(state));}catch(e){throw Error('本机解锁状态保存失败，请重试');}}
function mutate(fn){const s=read()||clone(state);const result=fn(s);balance(s);sync(s);s.revision++;try{io.write(clone(s));}catch(e){throw Error('本机保存失败，本次未记账，请检查存储空间后重试');}state=s;return clone(result===undefined?s:result);}
function item(s,itemId){const i=s.items.find(i=>i.id===itemId);if(!i)throw Error('找不到这件事');return i;}
function event(s,i,kind,cents,token,extra={},undoable=true){if(token&&s.entries.some(e=>e.token===token))return null;const e={id:id(s,'e'),itemId:i?.id||null,title:i?.title||extra.title,kind,cents,at:now(),token:token||null,...extra};s.entries.push(e);s.undoId=undoable?e.id:null;return {...e,amount:cents/100};}
const api={
 ...focus.create({
  read:()=>read()||clone(state), mutate, makeId:id, balance, dayKey, now,
  append:(s,item,kind,cents,timing)=>event(s,{id:item.id,title:item.name},kind,cents,null,{source:'focus',...timing},false),
 }),
 reload(){const s=read();if(s){if(sync(s)){try{io.write(clone(s));}catch(e){throw Error('本机解锁状态保存失败，请重试');}}state=s;}if(state.active&&state.active.status!=='ready'&&now()>=state.active.deadline)mutate(s=>{if(s.active&&now()>=s.active.deadline)s.active.status='ready';});return api.snapshot();},
 snapshot(){return {...clone(state),balance:balance(state)/100,...unlocks.resolve(balance(state),state.unlockedSkins)};},
 save(input){return mutate(s=>{const title=String(input.title||'').trim();if(!title||title.length>70)throw Error('名称需为1–70个字');if(!['habit','task'].includes(input.kind))throw Error('请选择习惯或倒计时任务');const cents=money(input.rate);if(cents<=0)throw Error('单价必须大于0');if(input.kind==='habit'&&cents>500)throw Error('习惯单次最多5硬币');const minutes=Number(input.minutes??25);if(input.kind==='task'&&(!Number.isFinite(minutes)||minutes<=0||!Number.isSafeInteger(Math.round(minutes*60000))||Math.round(minutes*60000)<1||now()+minutes*60000>8640000000000000))throw Error('请输入有效的正倒计时时长');const old=input.id?item(s,input.id):null;const importance=Number(input.importance||2);if(![1,2,3,4].includes(importance))throw Error('请选择重要程度');const value={id:old?.id||id(s,'i'),title,kind:input.kind,rate:cents/100,minutes,domain:String(input.domain||'生活').slice(0,18),importance,face:input.face||old?.face||FACES[Math.floor(Math.random()*FACES.length)],image:input.image||'',coverStyle:['paper','stamp','outline','lamb','cat','dog'].includes(input.coverStyle)?input.coverStyle:(old?.coverStyle||'paper'),createdAt:old?.createdAt??now(),order:old?.order??s.items.length,pinned:old?.pinned||false};if(old)s.items[s.items.indexOf(old)]=value;else s.items.push(value);return value;});},
 awardBubbleCoins(amount){
  if(amount!==1&&amount!==2)throw Error('气泡奖励须为1或2硬币');
  return mutate(s=>event(s,null,'bubbleReward',amount*100,null,{title:'翻篇水面',source:'turn-page-bubble'}));
 },
 complete(itemId,token){return mutate(s=>{const i=item(s,itemId);if(i.kind!=='habit')throw Error('计时任务请先完成倒计时再领取');return event(s,i,'complete',money(i.rate),token);});},
 abandon(itemId,token,expectedRunId){return mutate(s=>{if(token&&s.entries.some(e=>e.token===token))return null;const i=item(s,itemId);if(expectedRunId){if(!s.active||s.active.id!==expectedRunId||s.active.itemId!==itemId)throw Error('本轮计时已变化，请重新确认放弃');s.active=null;}else if(i.kind==='task'){throw Error('请从本轮计时详情确认放弃');}return event(s,i,'abandon',0,token);});},
 start(itemId,rule){return mutate(s=>{const i=item(s,itemId);if(i.kind!=='task')throw Error('这是单次习惯');if(s.active)throw Error('已有进行中或待领取任务，请先处理');const durationMs=Math.round(i.minutes*60000);s.active={id:id(s,'run'),itemId:i.id,title:i.title,rate:i.rate,durationMs,rule,status:'running',startedAt:now(),deadline:now()+durationMs};return s.active;});},
 settle(expectedRunId){return mutate(s=>{
  const a=s.active;
  if(!a||a.id!==expectedRunId||a.rule!=='time-awareness')throw Error('本轮计时已变化，请重新打开');
  const at=now();
  if(a.status!=='ready'&&at<a.deadline&&at-a.startedAt<=a.durationMs/2)throw Error('超过半程后就可以庆祝胜利');
  const durationMs=settlementTime(a,at);
  const e=event(s,{id:a.itemId,title:a.title},'taskClaim',rewardCents(60,durationMs,100),null,{runId:a.id,rate:60,durationMs});
  s.active=null;
  return e;
 });},
 claim(attention,expectedRunId){return mutate(s=>{const a=s.active;if(!a)throw Error('没有待领取的计时任务');if(expectedRunId&&expectedRunId!==a.id)throw Error('本轮计时已变化，请重新打开领取');if(a.status!=='ready'&&now()<a.deadline)throw Error('倒计时尚未结束');attention=Number(attention);if(!Number.isFinite(attention)||attention<0||attention>100)throw Error('注意力需在0–100%之间');if(s.entries.some(e=>e.runId===a.id))throw Error('这轮已领取');const cents=rewardCents(a.rate,a.durationMs,attention);const e=event(s,{id:a.itemId,title:a.title},'taskClaim',cents,null,{runId:a.id,attention,rate:a.rate,durationMs:a.durationMs});s.active=null;return e;});},
 saveCustomCoin(input){return mutate(s=>{sync(s);if(!s.workshopUnlocked)throw Error('余额首次达到'+workshop.UNLOCK_BALANCE+'币后开放硬币工坊');if(s.customCoins.length>=workshop.MAX_COINS)throw Error('本机已保存8枚自制币，先使用已有作品');const value=workshop.validate(input);const c={id:id(s,'custom'),name:'自制币 '+(s.customCoins.length+1),...value,createdAt:now()};s.customCoins.push(c);s.selectedSkin=c.id;return c;});},
 selectSkin(id){return mutate(s=>{sync(s);if(!s.unlockedSkins.includes(id)&&!(s.workshopUnlocked&&s.customCoins.some(c=>c.id===id)))throw Error('这枚硬币还未解锁');s.selectedSkin=id;return id;});},
 expense(amount,note,spentOn,token){const text=String(amount??'').trim();if(!/^(?:\d+|\d*\.\d{1,2})$/.test(text))throw Error('花销金额需为正数，最多两位小数');const [whole,part='']=text.split('.'),cents=Number((whole||'0')+part.padEnd(2,'0'));if(!Number.isSafeInteger(cents)||cents<=0)throw Error('请输入有效的正花销金额');const d=new Date(now()),today=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');spentOn=spentOn||today;const date=new Date(spentOn+'T12:00:00');if(!/^\d{4}-\d{2}-\d{2}$/.test(spentOn)||!Number.isFinite(date.getTime())||date.getFullYear()!==Number(spentOn.slice(0,4))||date.getMonth()+1!==Number(spentOn.slice(5,7))||date.getDate()!==Number(spentOn.slice(8,10)))throw Error('请填写有效日期');return mutate(s=>event(s,null,'expense',-cents,token,{title:String(note||'日常花销').trim().slice(0,70)||'日常花销',expenseCents:cents,currency:'CNY',coinRate:1,spentOn}));},
 manual(amount,note,token){const cents=money(amount);if(!cents)throw Error('收支金额不能为0');return mutate(s=>{if(token&&s.entries.some(e=>e.token===token))return null;if(balance(s)+cents<0)throw Error('硬币余额不足，本次支出未记入');return event(s,null,'manual',cents,token,{title:String(note||'手记硬币').trim().slice(0,70)});});},
 undo(expectedEventId){return mutate(s=>{if(expectedEventId&&s.undoId!==expectedEventId)throw Error('最近记录已变化，请重新确认撤销');const e=s.entries.find(e=>e.id===s.undoId);if(!e||e.kind==='undo'||e.undone)throw Error('没有可撤销的最近记录');e.undone=true;const undo={id:id(s,'e'),itemId:e.itemId,title:'撤销 · '+e.title,kind:'undo',cents:-e.cents,at:now(),reverses:e.id,...(e.kind==='expense'?{expenseCents:-e.expenseCents,currency:e.currency,coinRate:e.coinRate,spentOn:e.spentOn}: {})};s.entries.push(undo);s.undoId=null;return undo;});},
 pin(itemId){return mutate(s=>{const i=item(s,itemId);i.pinned=!i.pinned;});},
 move(itemId,delta){return mutate(s=>{const sorted=s.items.slice().sort((a,b)=>a.order-b.order);const n=sorted.findIndex(i=>i.id===itemId),j=Math.max(0,Math.min(sorted.length-1,n+delta));const [i]=sorted.splice(n,1);sorted.splice(j,0,i);sorted.forEach((i,n)=>i.order=n);});},
 stats(itemId){const es=state.entries.filter(e=>e.itemId===itemId&&!e.undone);return {completed:es.filter(e=>['complete','taskClaim'].includes(e.kind)).length,abandoned:es.filter(e=>e.kind==='abandon').length,earned:es.filter(e=>e.kind!=='undo').reduce((a,e)=>a+e.cents,0)/100};},
 list(filter={}){let items=state.items.filter(i=>(!filter.kind||i.kind===filter.kind)&&(!filter.domain||i.domain===filter.domain)&&(!filter.importance||i.importance===Number(filter.importance)));return items.map(i=>({...clone(i),...api.stats(i.id)})).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||(filter.sort==='used'?(b.completed+b.abandoned)-(a.completed+a.abandoned):filter.sort==='created'?b.createdAt-a.createdAt:a.order-b.order));}
};return api;
}
return {createStore,settlementTime,KEY,FACES,rewardCents,middleOf,titleOf,displayFace,dayKey,dailySummary};
});
