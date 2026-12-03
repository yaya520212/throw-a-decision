(function(root,factory){if(typeof module==='object')module.exports=factory();else root.StageBackground=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEY='decision-coin-stage-v1',DEFAULT='/assets/paper-edge.png';
const gallery = [
 ['husky','快够到了','/assets/stage-husky-apple.webp'],
 ['dusk','晚霞月桥','dusk'],
 ['pine-lake','松林蓝湖','pine-lake'],
 ['snow-birds','雪山飞鸟','snow-birds'],
 ['pottery','樱花海边陶艺室','pottery'],
 ['courtyard','云下蓝色庭院','courtyard'],
 ['stairs','下楼去看海','stairs'],
 ['bedroom','海风吹进卧室','bedroom'],
 ['peach','窗边水蜜桃','peach'],
 ['coast','海岸小路','coast'],
 ['laundry','晒衣露台','laundry'],
 ['sleeping-cat','小猫午睡','sleeping-cat'],
 ['blossoms','粉花透光','blossoms'],
 ['moon','叶间弯月','moon'],
 ['road','落日公路','road'],
 ['autumn-lake','雪峰秋湖','autumn-lake'],
 ['bridge','秋水石桥','bridge'],
 ['sunset-glass','杯中落日','sunset-glass']
].map(([id,name,file])=>({id,name,src:file.startsWith('/') ? file : '/assets/backgrounds/'+file+'.webp'}));
function randomBackground(random = Math.random) {
  return gallery[Math.floor(random()*gallery.length)];
}
const clone=x=>JSON.parse(JSON.stringify(x)),base=()=>({src:DEFAULT,name:'原有风景'});
function crop(iw,ih,w,h,zoom=1,px=0,py=0){if(![iw,ih,w,h,zoom,px,py].every(Number.isFinite)||Math.min(iw,ih,w,h)<=0)throw Error('图片尺寸无法读取');zoom=Math.max(1,Math.min(3,zoom));const scale=Math.max(w/iw,h/ih)*zoom,width=iw*scale,height=ih*scale,x=Math.max(-(width-w)/2,Math.min((width-w)/2,px)),y=Math.max(-(height-h)/2,Math.min((height-h)/2,py)),left=(w-width)/2+x,top=(h-height)/2+y;return {width,height,left,top,x,y,source:{x:-left/scale,y:-top/scale,width:w/scale,height:h/scale}};}
function create(io){let state;try{const raw=io.read();state=raw?(typeof raw==='string'?JSON.parse(raw):clone(raw)):{version:1,current:base(),previous:null,random:true};if(state.version!==1||!state.current||typeof state.current.src!=='string')throw Error('格式不完整');}catch(_){throw Error('背景读取失败，请重试；原图未被替换');}
function commit(next){try{io.write(clone(next));}catch(_){throw Error('背景保存失败，原背景仍保留');}state=next;return clone(state);}
return {snapshot:()=>clone(state),save(value){return commit({version:1,current:clone(value),previous:clone(state.current),previousRandom:state.random===true,random:false});},useRandom(){return commit({...state,previous:clone(state.current),previousRandom:state.random===true,random:true});},reset(){return this.save(base());},restore(){if(!state.previous)return clone(state);return commit({version:1,current:clone(state.previous),previous:clone(state.current),random:state.previousRandom===true,previousRandom:state.random===true});}};}
return {KEY,DEFAULT,gallery,randomBackground,crop,create};
});
