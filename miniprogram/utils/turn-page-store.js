(function(root,factory){if(typeof module==='object')module.exports=factory();else root.TurnPageStore=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='decision-coin-turn-page-v2';
const FACE_SET=1;
const FACE_LIBRARY={
 heavy: [
 "(´இωஇ｀)",
 "( ꒪⌓ ꒪)",
 "(ꐦ°᷄д°᷅)",
 "(৹ᵒ̴̶̷᷄́ฅᵒ̴̶̷᷅৹)",
 "(¯﹃¯ԅ)",
 "（ﾉ´д｀）",
 "꒦ິ^꒦ິ",
 "_(눈_눈」∠)_",
 "(╯°□°)╯",
 "(눈_눈)"
],
 light: [
 "🍭(ᵔᵕᵔ˶)",
 "づ♡ど",
 "(⸝⸝>ᴗ(>ᴗ<⸝⸝)",
 "( ˘▽˘)っ♨",
 "(✧◡✧)",
 "ദ്ദി˶•̀֊•́)✧",
 ">ᴗoಣ",
 "(ᐥᐜᐥ)♡︎ᐝ",
 "๑>ᴗ<๑",
 "⁎⁍̴̛ᴗ⁍̴̛⁎",
 "(ᵔᵕᵔ)"
],
};
const SAFE_FACES=[...FACE_LIBRARY.heavy,...FACE_LIBRARY.light];
const faceBubbles=side=>FACE_LIBRARY[side].map((face,index)=>({id:side+'-face-'+index,kind:'face',face}));
const DEFAULTS={version:2,faceSet:FACE_SET,seq:100,heavy:[
 {id:'h1',kind:'word',text:'紧张',reframe:'紧张其实是兴奋，是身体在调动资源帮你应对挑战'},
 {id:'h2',kind:'word',text:'恐惧',reframe:'恐惧其实是雷达，它在提醒你前面有你真正看重的东西'},
 {id:'h3',kind:'word',text:'烦躁',reframe:'烦躁其实是边界感，说明当前的环境或节奏配不上你的专注'},
 {id:'h4',kind:'word',text:'焦虑',reframe:'焦虑其实是未雨绸缪，只是大脑提前把未来的题拿出来算了'},
 {id:'h5',kind:'word',text:'内疚',reframe:'内疚其实是责任心，说明你心里有一套想变得更好的标准'},
 {id:'h6',kind:'word',text:'傲慢',reframe:'傲慢其实是自信过载，你只是太想保护自己不被轻视'},
 {id:'h7',kind:'word',text:'嫉妒',reframe:'嫉妒其实是指南针，它在告诉你“原来我也想要那个”'},
 {id:'h8',kind:'word',text:'暴怒',reframe:'暴怒其实是能量爆发，是你的底线被踩到后的本能反击'},
 {id:'h9',kind:'word',text:'懒惰',reframe:'懒惰其实是节能模式，身体在提醒你这件事还没找到意义'},
 {id:'h10',kind:'word',text:'贪婪',reframe:'贪婪其实是生存能力强，否则在远古早就饿死了'},
 {id:'h11',kind:'word',text:'暴食',reframe:'暴食其实是快速充电，大脑在用最直接的方式讨好自己'},
 {id:'h12',kind:'word',text:'贪欢',reframe:'贪欢其实是对快乐的诚实，你只是太久没有好好放松了'},
 {id:'h13',kind:'word',text:'低落',reframe:'低落其实是系统强制休眠，大脑在帮你省电修复'},
 {id:'h14',kind:'word',text:'迷茫',reframe:'迷茫其实是路口，说明你正在走出旧地图的边界'},
 {id:'h15',kind:'word',text:'麻木',reframe:'麻木其实是防护服，你在用“没感觉”替自己挡伤害'},
 {id:'h16',kind:'word',text:'委屈',reframe:'委屈其实是信号弹，提醒你刚才又把别人的期待排在自己前面了'},
 {id:'h17',kind:'word',text:'羞耻',reframe:'羞耻其实是护栏，说明你很在意自己的体面和边界'},
 {id:'h18',kind:'word',text:'孤单',reframe:'孤单其实是信号器，说明你此刻渴望真正的看见与连接'},
 {id:'h19',kind:'word',text:'拖延',reframe:'拖延其实是怕出错的防御，你在等一个“万全”的幻觉'},
 {id:'h20',kind:'word',text:'急躁',reframe:'急躁其实是太想把事情做成，只是把油门踩太重了'},
 ...faceBubbles('heavy'),
],light:[
 {id:'l1',kind:'word',text:'松弛',reframe:'像狐狸尼克一样松弛'},
 {id:'l2',kind:'word',text:'好奇',reframe:'像漫游仙境的爱丽丝一样好奇'},
 {id:'l3',kind:'word',text:'笃定',reframe:'像《肖申克的救赎》里的安迪一样笃定'},
 {id:'l4',kind:'word',text:'洒脱',reframe:'像苏轼一样洒脱'},
 {id:'l5',kind:'word',text:'无畏',reframe:'像大闹天宫的孙悟空一样无畏'},
 {id:'l6',kind:'word',text:'热血',reframe:'像路飞一样热血'},
 {id:'l7',kind:'word',text:'温柔',reframe:'像《背影》里买橘子的父亲一样温柔'},
 {id:'l8',kind:'word',text:'专注',reframe:'像卖油翁倒油时一样专注'},
 {id:'l9',kind:'word',text:'通透',reframe:'像《功夫熊猫》的乌龟大师一样通透'},
 {id:'l10',kind:'word',text:'坦然',reframe:'像《阿甘正传》的阿甘一样坦然'},
 {id:'l11',kind:'word',text:'自由',reframe:'像庄子一样自由'},
 {id:'l12',kind:'word',text:'乐观',reframe:'像海绵宝宝一样乐观'},
 {id:'l13',kind:'word',text:'清醒',reframe:'像鲁迅一样清醒'},
 {id:'l14',kind:'word',text:'鲜活',reframe:'像看到四十四次日落的小王子一样鲜活'},
 {id:'l15',kind:'word',text:'释怀',reframe:'像《寻梦环游记》里的埃克托一样释怀'},
 {id:'l16',kind:'word',text:'欣赏',reframe:'像伯牙遇到子期一样欣赏'},
 {id:'l17',kind:'word',text:'谦虚',reframe:'像袁隆平在稻田里一样谦虚'},
 {id:'l18',kind:'word',text:'自洽',reframe:'像陶渊明采菊东篱下时一样自洽'},
 {id:'l19',kind:'word',text:'舒展',reframe:'像走出考场的高三生一样舒展'},
 {id:'l20',kind:'word',text:'自信',reframe:'像李白喊出“天生我材必有用”时一样自信'},
 {id:'l21',kind:'word',text:'温暖',reframe:'像驯服了狐狸的小王子一样温暖'},
 {id:'l22',kind:'word',text:'依赖',reframe:'像小王子和玫瑰一样彼此依赖'},
 {id:'l23',kind:'word',text:'果断',reframe:'像花木兰替父从军时一样果断'},
 {id:'l24',kind:'word',text:'从容',reframe:'像诸葛亮在城楼上弹琴退敌时一样从容'},
 {id:'l25',kind:'word',text:'相信',reframe:'像为渐冻症努力的蔡磊一样相信'},
 {id:'l26',kind:'word',text:'奉献',reframe:'像张桂梅老师一样奉献'},
 ...faceBubbles('light'),
]};
const clone=value=>JSON.parse(JSON.stringify(value));
function valid(value){return value&&value.version===2&&Array.isArray(value.heavy)&&Array.isArray(value.light)&&Number.isSafeInteger(value.seq)&&[...value.heavy,...value.light].every(item=>['word','face'].includes(item.kind));}
function migrate(value){if(!value||value.version!==1)return value;const next=clone(DEFAULTS);for(const side of ['heavy','light'])for(const item of value[side]||[]){if(!item.custom)continue;const text=String(item.text||'').trim().slice(0,12);if(!text)continue;const group='g'+(++next.seq);next[side].push({id:(side==='heavy'?'h':'l')+(++next.seq),kind:'word',text,custom:true,group});if(typeof item.face==='string'&&item.face)next[side].push({id:(side==='heavy'?'hf':'lf')+(++next.seq),kind:'face',face:item.face,custom:true,group});}return next;}
function updateDefaultActions(state) {
 for (const side of ['heavy', 'light']) {
  const customWords = state[side].filter(item => item.kind === 'word' && item.custom);
  const faces = state[side].filter(item => item.kind === 'face');
  const defaultWords = DEFAULTS[side].filter(item => item.kind === 'word').map(item => ({ ...item }));
  state[side] = [...defaultWords, ...customWords, ...faces];
 }
}
function updateFaceSet(state) {
 if(state.faceSet===FACE_SET)return;
 for(const side of ['heavy','light']){
  state[side]=state[side].filter(item=>item.kind!=='face'||item.custom);
  state[side].push(...faceBubbles(side));
 }
 state.faceSet=FACE_SET;
}
function createStore(io={}){let state,hadRaw=false,wasLegacy=false;try{const raw=io.read?.();hadRaw=!!raw;state=raw?(typeof raw==='string'?JSON.parse(raw):clone(raw)):clone(DEFAULTS);wasLegacy=state?.version===1;state=migrate(state);}catch(_){throw Error('翻篇气泡读取失败');}if(!valid(state))throw Error('翻篇气泡数据不完整');updateDefaultActions(state);updateFaceSet(state);if(!hadRaw||wasLegacy)io.write?.(clone(state));const save=next=>{io.write?.(clone(next));state=next;};return {
 snapshot(){return clone(state);},
 add(side,text,face=''){if(!['heavy','light'].includes(side))throw Error('请选择翻篇的一面');text=String(text||'').trim();face=String(face||'').trim();if(text.length<1||text.length>12)throw Error('气泡文字需1–12个字');if(side==='light'&&/(刷视频|刷小动物|小动物|掌控权)/.test(text))throw Error('换一个离开屏幕、让身体动一下的做法');if(face&&!SAFE_FACES.includes(face))throw Error('这个颜文字可能在部分手机变形，请使用下方兼容示例');const next=clone(state),group='g'+(++next.seq),word={id:(side==='heavy'?'h':'l')+(++next.seq),kind:'word',text,custom:true,group};next[side].push(word);if(face)next[side].push({id:(side==='heavy'?'hf':'lf')+(++next.seq),kind:'face',face,custom:true,group});save(next);return clone(word);},
 remove(side,id){if(!['heavy','light'].includes(side))throw Error('请选择翻篇的一面');const next=clone(state),found=next[side].find(item=>item.id===id);if(!found)return false;next[side]=next[side].filter(item=>found.group?item.group!==found.group:item.id!==id);save(next);return true;}
 };}
// 2026 年中国大陆放假、调休与补班后的工作日数。
const WORKDAYS_2026=248;
function timeBenchmark(){return {year:2026,workdays:WORKDAYS_2026,yuanPerMinute:1,yuanPerHour:60,awareHoursPerDay:8,annualYuan:60*8*WORKDAYS_2026};}
function targetMinuteValue(annual){annual=Number(annual);if(!Number.isFinite(annual)||annual<0)throw Error('请填写有效的目标年收入');return Number((annual/timeBenchmark().annualYuan).toFixed(2));}
return {createStore,timeBenchmark,targetMinuteValue,KEY,SAFE_FACES};
});
