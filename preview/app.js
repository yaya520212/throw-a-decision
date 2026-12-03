// Per-load review capture only; hides an injected browser widget without changing extension settings.
if(new URLSearchParams(location.search).has('capture'))document.documentElement.classList.add('capture-review');
// Original local sound assets, decoded once. Resume only from a user gesture.
let audioContext=null;
const buffers={},sources=new Set();
function prepareAudio(resume=true){
 try{
  if(!audioContext){const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;audioContext=new AudioCtx();
   for(const name of ['charge','toss','land'])fetch('../miniprogram/assets/sounds/'+name+'.wav').then(r=>{if(!r.ok)throw Error('sound unavailable');return r.arrayBuffer();}).then(b=>audioContext.decodeAudioData(b)).then(b=>buffers[name]=b).catch(()=>{});
  }
  if(resume && audioContext.state==='suspended')audioContext.resume().catch(()=>{});
 }catch(_){}
}
function stopSound(name){for(const source of sources){if(source.soundName===name){try{source.stop();}catch(_){}}}}
function stopSounds(){for(const source of sources){try{source.stop();}catch(_){}}sources.clear();}
const backgroundQa=new URLSearchParams(location.search).get('qa'),backgroundKey=StageBackground.KEY+(backgroundQa?'::qa-'+backgroundQa:'');
const backgroundIO={
 readBackground:()=>localStorage.getItem(backgroundKey),writeBackground:s=>localStorage.setItem(backgroundKey,JSON.stringify(s)),
 stageSize:()=>{const r=document.querySelector('.page').getBoundingClientRect();return {width:r.width,height:r.height};},
 chooseBackground:()=>new Promise((resolve,reject)=>{const input=document.createElement('input');input.type='file';input.accept='image/*';input.oncancel=()=>resolve(null);input.onchange=()=>{const file=input.files[0];if(!file){resolve(null);return;}if(file.size>20*1024*1024){reject(Error('请选择20MB以内的图片'));return;}const src=URL.createObjectURL(file),image=new Image();image.onload=()=>resolve({src,width:image.naturalWidth,height:image.naturalHeight,image});image.onerror=()=>{URL.revokeObjectURL(src);reject(Error('图片无法解码'));};image.src=src;};input.click();}),
 releaseBackground:image=>{if(image?.src?.startsWith('blob:'))URL.revokeObjectURL(image.src);},
 exportBackground:async(image,r)=>{const canvas=document.createElement('canvas');let width=Math.min(720,image.width),height=Math.round(width*r.height/r.width);if(height>1600){width=Math.round(width*1600/height);height=1600;}for(let pass=0;pass<3;pass++){canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(image.image,r.x,r.y,r.width,r.height,0,0,width,height);for(const quality of [.84,.7,.55,.4]){const data=canvas.toDataURL('image/jpeg',quality);if(data.length<=330000)return data;}width=Math.round(width*.8);height=Math.round(height*.8);}throw Error('压缩后仍过大，请换一张图片');}
};

const workshopIO={
 stageSize:backgroundIO.stageSize,chooseWorkshop:backgroundIO.chooseBackground,releaseWorkshop:backgroundIO.releaseBackground,
 exportWorkshop:async(image,r)=>{const canvas=document.createElement('canvas');for(const size of [384,320,256]){canvas.width=size;canvas.height=size;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,size,size);ctx.fillStyle="#FFF8E9";ctx.fillRect(0,0,size,size);ctx.drawImage(image.image,r.x,r.y,r.width,r.height,0,0,size,size);for(const quality of [.88,.72,.55]){const data=canvas.toDataURL('image/jpeg',quality);if(data.length<=170000)return data;}}throw Error('压缩后仍过大，请换一张图片');}
};
const page=CoinShell(CatCoinPage({
 sound(name,options={}){if(!audioContext||audioContext.state!=='running'||!buffers[name])return;const source=audioContext.createBufferSource(),gain=audioContext.createGain();source.buffer=buffers[name];gain.gain.value=name==='charge'?.22:.5;source.soundName=name;if(options.duration)source.playbackRate.value=Math.max(.65,Math.min(1.45,source.buffer.duration/options.duration));source.connect(gain);gain.connect(audioContext.destination);sources.add(source);source.onended=()=>{sources.delete(source);source.disconnect();gain.disconnect();};source.start();document.querySelector('#app').dataset.lastSound=name;},
 stopSound,
 stopSounds,
 destroySounds(){stopSounds();audioContext?.close().catch(()=>{});audioContext=null;}
}),{...backgroundIO,read:()=>localStorage.getItem(HabitStore.KEY+(new URLSearchParams(location.search).get('qa')?'::qa-'+new URLSearchParams(location.search).get('qa'):'')),write:s=>localStorage.setItem(HabitStore.KEY+(new URLSearchParams(location.search).get('qa')?'::qa-'+new URLSearchParams(location.search).get('qa'):''),JSON.stringify(s)),navigate:tab=>location.href='./'+(tab==='turn'?'turn-page':tab==='focus'?'focus':'habits')+'.html?capture=1'+(tab==='timer'?'&timer=1':'')+(new URLSearchParams(location.search).get('qa')?'&qa='+encodeURIComponent(new URLSearchParams(location.search).get('qa')):'')});
WorkshopShell(page,{...workshopIO,read:()=>localStorage.getItem(HabitStore.KEY+(backgroundQa?'::qa-'+backgroundQa:'')),write:s=>localStorage.setItem(HabitStore.KEY+(backgroundQa?'::qa-'+backgroundQa:''),JSON.stringify(s))});
document.addEventListener('pointerdown',prepareAudio,{capture:true});
document.addEventListener('keydown',prepareAudio,{capture:true});
page.setData=function(update){Object.assign(this.data,update);render();};
const bindings=[];
const evaluate=expr=>new Function('s','with(s){return ('+expr+')}')(page.data);
const interpolate=template=>template.replace(/{{([\s\S]*?)}}/g,(_,expr)=>{const v=evaluate(expr);return v==null?'':String(v);});
const walker=document.createTreeWalker(document.querySelector('#app'),NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const node=walker.currentNode;
 if(node.nodeType===3&&node.textContent.includes('{{'))bindings.push({node,text:node.textContent});
 if(node.nodeType!==1)continue;
 for(const attr of [...node.attributes]){
  if(attr.name.startsWith('data-event-')){
   const event=attr.name.slice(11);
   if(event.startsWith('touch'))continue;
   node.addEventListener(event==='tap'?'click':event,e=>{if(event==='tap')document.activeElement?.blur();page[attr.value]({currentTarget:node,detail:{value:node.value}});});
  }
  else if(attr.value.includes('{{'))bindings.push({node,attr:attr.name==='data-bound-src'?'src':attr.name,template:attr.value});
 }
}
function render(){for(const b of bindings){if(b.text!==undefined){b.node.textContent=interpolate(b.text);continue;}if(b.attr.startsWith('data-bool-'))b.node[b.attr.slice(10)]=!!evaluate(b.template.slice(2,-2));else if(b.attr==='value'){const value=interpolate(b.template);if(b.node.value!==value)b.node.value=value;}else {let value=interpolate(b.template);if(b.attr==='src'&&value.startsWith('/assets/'))value='../miniprogram'+value;if(b.attr==='src'&&!value)b.node.removeAttribute('src');else b.node.setAttribute(b.attr,value);}}}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)page.data.gentle=true;


render();

const zone=document.querySelector('.gesture-zone');
BindCoinGesture(zone,page,window,document);

// Preview-only controls: exercise flight visuals without pretending to test touch hardware.
if(new URLSearchParams(location.search).has('lab')){
 const panel=document.createElement('aside');panel.style.cssText='position:fixed;left:8px;bottom:8px;z-index:100;background:#fff;padding:8px;border:1px solid #ccc;font:12px sans-serif';
 const label=document.createElement('div');label.textContent='本地动效检查';panel.append(label);
 for(const [label,power] of [['低抛',.12],['中抛',.5],['满蓄力',1]]){const button=document.createElement('button');button.textContent=label;button.style.cssText='margin:5px;padding:6px';button.addEventListener('click',()=>page.launch(power));panel.append(button);}
 document.body.append(panel);
}

let keyboardHeld=false;
zone.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();if(e.repeat||keyboardHeld||!page.available())return;keyboardHeld=true;page.start({touches:[{identifier:'keyboard',clientX:0,clientY:0}]});});
zone.addEventListener('keyup',e=>{if((e.key==='Enter'||e.key===' ')&&keyboardHeld){e.preventDefault();keyboardHeld=false;page.end({changedTouches:[{identifier:'keyboard',clientX:0,clientY:0}]});}});
zone.addEventListener('blur',()=>{if(keyboardHeld){keyboardHeld=false;page.cancelGesture();}});


prepareAudio(false);

document.addEventListener('keydown',e=>{if(!page.data.skinSheet||page.data.workshopSheet)return;if(e.key==='Escape'){if(page.data.infoSkin){page.closeSkinInfo();}else{page.closeSkins();document.querySelector('.skin-entry').focus({preventScroll:true});}}if(e.key==='Tab'){const buttons=[...document.querySelectorAll('.skin-sheet button')].filter(b=>b.getClientRects().length&&!b.disabled);const i=buttons.indexOf(document.activeElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}});
const openSkinSheet=page.openSkins;page.openSkins=function(){openSkinSheet.call(this);if(this.data.skinSheet)document.querySelector('.sheet-close').focus({preventScroll:true});};

const showInfo=page.showSkinInfo;page.showSkinInfo=function(e){showInfo.call(this,e);if(this.data.infoSkin)document.querySelector('.info-back').focus();};
const closeInfo=page.closeSkinInfo;page.closeSkinInfo=function(){const id=this.data.infoSkin;closeInfo.call(this);document.querySelector('.skin-about[data-skin="'+id+'"]')?.focus();};
const choose=page.chooseSkin;page.chooseSkin=function(e){choose.call(this,e);if(!this.data.skinSheet)document.querySelector('.skin-entry').focus({preventScroll:true});};

page.onShow();

let cropPointer=null;document.addEventListener('pointerdown',e=>{if(!e.target.closest('.crop-frame')||!page.data.cropActive)return;if(cropPointer!==null){cropPointer=null;page.cropEnd();return;}cropPointer=e.pointerId;page.cropStart({touches:[e]});});window.addEventListener('pointermove',e=>{if(cropPointer!==e.pointerId)return;if(e.cancelable)e.preventDefault();page.cropMove({touches:[e]});},{passive:false});window.addEventListener('pointerup',e=>{if(cropPointer!==e.pointerId)return;cropPointer=null;page.cropEnd();});window.addEventListener('pointercancel',()=>{cropPointer=null;page.cropEnd();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&page.data.backgroundSheet)page.closeBackground();if(e.key==='Tab'&&page.data.backgroundSheet){const controls=[...document.querySelectorAll('.background-panel button,.background-panel input')].filter(b=>b.getClientRects().length&&!b.disabled);if(controls.length){e.preventDefault();const i=controls.indexOf(document.activeElement);controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus();}}});

let workshopPointer=null;const workshopPointers=new Set();window.addEventListener('pointerdown',e=>{workshopPointers.add(e.pointerId);if(workshopPointers.size>1){workshopPointer=null;page.workshopCropEnd();return;}if(e.target.closest('.workshop-crop')&&page.data.workshopCropActive){workshopPointer=e.pointerId;page.workshopCropStart({touches:[e]});}});window.addEventListener('pointermove',e=>{if(workshopPointer!==e.pointerId)return;if(e.cancelable)e.preventDefault();page.workshopCropMove({touches:[e]});},{passive:false});window.addEventListener('pointerup',e=>{workshopPointers.delete(e.pointerId);if(workshopPointer===e.pointerId){workshopPointer=null;page.workshopCropEnd();}});window.addEventListener('pointercancel',e=>{workshopPointers.delete(e.pointerId);workshopPointer=null;page.workshopCropEnd();});
document.addEventListener('keydown',e=>{if(!page.data.workshopSheet)return;if(e.key==='Escape'){if(page.data.workshopCropActive)page.cancelWorkshopCrop();else page.closeWorkshop();}if(e.key==='Tab'){const controls=[...document.querySelectorAll('.workshop-panel button,.workshop-panel input')].filter(b=>b.getClientRects().length&&!b.disabled);if(controls.length){e.preventDefault();const i=controls.indexOf(document.activeElement);controls[(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus();}}});

window.addEventListener('blur',()=>{workshopPointer=null;workshopPointers.clear();page.workshopCropEnd();});document.addEventListener('visibilitychange',()=>{if(document.hidden){workshopPointer=null;workshopPointers.clear();page.workshopCropEnd();}});
