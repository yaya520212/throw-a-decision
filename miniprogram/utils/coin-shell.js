(function(root,factory){if(typeof module==='object')module.exports=factory(require('./habit-store'),require('./coin-unlocks'),require('./stage-background'),require('./coin-workshop'));else root.CoinShell=factory(root.HabitStore,root.CoinUnlocks,root.StageBackground,root.CoinWorkshop);})(typeof globalThis!=='undefined'?globalThis:this,function(core,unlocks,bg,workshop){
return function(page,io){let target=page,interval=null,store=null,prefs=null,cropImage=null,cropGesture=null,cropGeometry=null;const randomScene=reroll=>io.getLaunchBackground?.(reroll)||bg.randomBackground(io.randomBackground);let sessionBackground;const oldHide=page.onHide,oldUnload=page.onUnload,oldShow=page.onShow,select=page.selectSkin,available=page.available,info=page.showSkinInfo;
Object.assign(target.data,{shellActive:null,shellError:'',skinAccess:{},skinCount:unlocks.ALL.length,skinTotal:unlocks.ALL.length,skinBalance:'0.00',unlockNext:0,unlockRemaining:'0.00',infoLocked:false,infoUnlock:0,backgroundSheet:false,backgroundSrc:bg.DEFAULT,backgroundGallery:bg.gallery,backgroundRandom:true,wallpaperWorkshopUnlocked:false,backgroundCustom:false,backgroundPrevious:false,cropActive:false,cropSrc:'',cropFrameStyle:'',cropImageStyle:'',cropZoom:100,backgroundBusy:false});
function update(){try{if(!store)store=core.createStore(io);const s=store.reload(),access={};s.unlockedSkins.forEach(id=>access[id]=true);target.setData({skinAccess:access,skinCount:s.unlockedSkins.length,skinBalance:s.balance.toFixed(2),wallpaperWorkshopUnlocked:s.wallpaperWorkshopUnlocked,unlockNext:s.unlockNext,unlockRemaining:s.unlockRemaining.toFixed(2)});target.refreshWorkshop?.(s);if(target.data.skin!==s.selectedSkin&&['ready','result'].includes(target.data.phase)){const custom=s.customCoins.find(c=>c.id===s.selectedSkin);select.call(target,s.selectedSkin,custom?workshop.asSkin(custom):undefined);}const a=s.active;if(!a){if(target.data.shellActive)target.setData({shellActive:null});return;}const remaining=a.status==='ready'?0:Math.max(0,a.deadline-Date.now()),sec=Math.ceil(remaining/1000);target.setData({shellActive:{...a,ready:remaining===0||a.status==='ready',clock:String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'),percent:a.status==='ready'?100:Math.min(100,Math.max(0,(Date.now()-a.startedAt)/a.durationMs*100))}});}catch(e){target.setData({shellError:e.message});}}
page.refreshCoins=update;
page.selectSkin=function(id){if(!['ready','result'].includes(this.data.phase))return false;try{if(!store)store=core.createStore(io);store.selectSkin(id);const custom=store.snapshot().customCoins.find(c=>c.id===id);const ok=select.call(this,id,custom?workshop.asSkin(custom):undefined);this.setData({shellError:''});update();return ok;}catch(e){this.setData({shellError:e.message});return false;}};
page.showSkinInfo=function(e){info.call(this,e);const id=e.currentTarget.dataset.skin;this.setData({infoLocked:!this.data.skinAccess[id],infoUnlock:unlocks.threshold(id)||0});};
page.available=function(){return !this.data.backgroundSheet&&!this.data.cropActive&&available.call(this);};
function showBackground(){
 const s=prefs.snapshot();
 const random=s.random || !s.current.src;
 if(random && (!sessionBackground || io.getLaunchBackground))sessionBackground=randomScene();
 const current=random ? sessionBackground : s.current;
 target.setData({backgroundSrc:current.src,backgroundCustom:current.src!==bg.DEFAULT,backgroundRandom:!!random,backgroundPrevious:!!s.previous});
}
function loadBackground(){
 prefs=bg.create({read:()=>io.readBackground?.(),write:s=>{if(!io.writeBackground)throw Error('no storage');io.writeBackground(s);}});
 showBackground();
}
page.openBackground=function(){
 if(!this.available())return;
 try{loadBackground();this.setData({backgroundSheet:true,shellError:''});}
 catch(e){this.setData({shellError:e.message});}
};
page.closeBackground=function(){if(this.data.backgroundBusy)return;this.cancelCrop();this.setData({backgroundSheet:false});};
page.backgroundPreset=function(e){
 const id=e.currentTarget.dataset.value;
 const preset=bg.gallery.find(item=>item.id===id) || (id==='paper'?{src:'',name:'暖纸留白'}:null);
 if(!preset)return;
 try{prefs.save(preset);showBackground();this.closeBackground();}
 catch(e){this.setData({shellError:e.message});}
};
page.randomizeBackground=function(){
 try{prefs.useRandom();sessionBackground=randomScene(true);showBackground();this.closeBackground();}
 catch(e){this.setData({shellError:e.message});}
};
page.restoreBackground=function(){try{prefs.restore();showBackground();this.setData({shellError:''});}catch(e){this.setData({shellError:e.message});}};
page.backgroundError=function(){
 const failed=this.data.backgroundSrc;
 if(!failed)return;
 const fallback=bg.gallery.find(item=>item.src!==failed);
 const src=failed===bg.DEFAULT?'':(bg.gallery.some(item=>item.src===failed)?bg.DEFAULT:fallback.src);
 this.setData({backgroundSrc:src,backgroundCustom:!!src&&src!==bg.DEFAULT,shellError:'所选背景暂时无法打开，已显示备用背景。'});
};
function drawCrop(){if(!cropImage)return;const size=io.stageSize?.()||{width:390,height:844};const ratio=Math.min((size.width-48)/size.width,Math.min(size.height*.55,450)/size.height);const w=size.width*ratio,h=size.height*ratio;cropGeometry=bg.crop(cropImage.width,cropImage.height,w,h,target.data.cropZoom/100,cropImage.x||0,cropImage.y||0);cropImage.x=cropGeometry.x;cropImage.y=cropGeometry.y;target.setData({cropFrameStyle:'width:'+w+'px;height:'+h+'px;',cropImageStyle:'width:'+cropGeometry.width+'px;height:'+cropGeometry.height+'px;left:'+cropGeometry.left+'px;top:'+cropGeometry.top+'px;'});}
page.uploadBackground=async function(){if(this.data.backgroundBusy)return;try{if(!store?.reload().wallpaperWorkshopUnlocked)throw Error('余额达 10 币即可解锁');const image=await io.chooseBackground?.();if(!image)return;cropImage=image;this.setData({cropActive:true,cropSrc:image.src,cropZoom:100,shellError:''});drawCrop();}catch(e){this.setData({shellError:'图片未打开：'+e.message});}};
page.cropZoom=function(e){this.setData({cropZoom:Number(e.detail.value)});drawCrop();};
page.cropStart=function(e){if(!cropImage||e.touches?.length!==1)return;const t=e.touches[0];cropGesture={x:t.clientX,y:t.clientY,px:cropImage.x,py:cropImage.y};};
page.cropMove=function(e){if(!cropGesture||!cropImage)return;if(e.touches?.length!==1){cropGesture=null;return;}const t=e.touches[0];cropImage.x=cropGesture.px+t.clientX-cropGesture.x;cropImage.y=cropGesture.py+t.clientY-cropGesture.y;drawCrop();};
page.cropEnd=function(){cropGesture=null;};
page.cropPan=function(e){if(!cropImage)return;cropImage.x+=(Number(e.currentTarget.dataset.x)||0)*24;cropImage.y+=(Number(e.currentTarget.dataset.y)||0)*24;drawCrop();};
page.cancelCrop=function(){if(this.data.backgroundBusy)return;io.releaseBackground?.(cropImage);cropImage=null;cropGesture=null;cropGeometry=null;this.setData({cropActive:false,cropSrc:''});};
page.confirmCrop=async function(){if(!cropImage||this.data.backgroundBusy)return;this.setData({backgroundBusy:true});let src;try{src=await io.exportBackground(cropImage,cropGeometry.source);prefs.save({src,name:'自选背景'});showBackground();this.setData({backgroundBusy:false,shellError:''});this.cancelCrop();}catch(e){if(src)io.discardBackground?.(src);this.setData({backgroundBusy:false,shellError:'背景未替换：'+e.message});}};
page.navHabits=()=>io.navigate('turn');page.navLedger=()=>io.navigate('habits');page.navTimer=()=>io.navigate('timer');page.navFocus=()=>io.navigate('focus');
page.onShow=function(){target=this;oldShow?.call(this);update();try{loadBackground();}catch(e){this.setData({shellError:e.message});}if(!interval)interval=setInterval(update,1000);};
page.onHide=function(){oldHide?.call(this);if(interval)clearInterval(interval);interval=null;cropGesture=null;};
page.onUnload=function(){oldUnload?.call(this);if(interval)clearInterval(interval);interval=null;io.releaseBackground?.(cropImage);cropImage=null;};
return page;
};
});
