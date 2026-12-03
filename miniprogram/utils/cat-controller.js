(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./skins'));else root.CatCoinPage=factory(root.CoinSkins);})(typeof globalThis!=='undefined'?globalThis:this,function(skins){

 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 function skinData(id,custom){const s=custom||skins[id];return {skin:id,skinName:s.name,frontName:s.front,backName:s.back,frontLabel:s.front,backLabel:s.back,frontTheme:s.frontTheme,backTheme:s.backTheme,asset:s.asset,backAsset:s.backAsset||s.asset,frontStyle:s.frontStyle,backStyle:s.backStyle};}
 return function(platform={}){
  const now=platform.now||Date.now,later=platform.later||setTimeout,cancel=platform.cancel||clearTimeout;
  return {
   data:Object.assign(skinData('royal'),{phase:'ready',face:'front',handPose:'grip',handAsset:'/assets/hand-female-v3.webp',handStyle:'',handFailed:false,skinSheet:false,infoSkin:'',infoName:'',infoFront:'',infoBack:'',infoDescription:'',infoAsset:'',infoBackAsset:'',infoFrontStyle:'',infoBackStyle:'',infoFrontTheme:'',infoBackTheme:'',gentle:false,soundOn:true,sky:false,power:0,charge:0,chargeReady:false,dragX:0,dragY:0,flightStyle:'',hint:'',imageFailed:false,hasTossed:false}),
   available(){return !this.data.skinSheet&&(this.data.phase==='ready'||this.data.phase==='result');},
   selectSkin(id,custom){if((!skins[id]&&!custom)||!['ready','result'].includes(this.data.phase))return false;this.setData(Object.assign(skinData(id,custom),{skinSheet:false,infoSkin:'',imageFailed:false,handPose:'grip',phase:'ready',face:'front',sky:false,hasTossed:false,hint:''}));return true;},
   openSkins(){if(this.available())this.setData({skinSheet:true});},
   closeSkins(){this.setData({skinSheet:false,infoSkin:''});},
   showSkinInfo(e){const id=e.currentTarget.dataset.skin,s=skins[id];if(!this.data.skinSheet||!s)return;this.setData({infoSkin:id,infoName:s.name,infoFront:s.front,infoBack:s.back,infoDescription:s.description,infoAsset:s.asset,infoBackAsset:s.backAsset||s.asset,infoFrontStyle:s.frontStyle,infoBackStyle:s.backStyle,infoFrontTheme:s.frontTheme,infoBackTheme:s.backTheme});},
   closeSkinInfo(){this.setData({infoSkin:''});},
   chooseSkin(e){this.selectSkin(e.currentTarget.dataset.skin);},
   handError(){this.setData({handFailed:true});},
   toggleMotion(){if(this.available())this.setData({gentle:!this.data.gentle});},
   toggleSound(){this.setData({soundOn:!this.data.soundOn});if(!this.data.soundOn)this.stopSounds();},
   playSound(name,options){if(!this.data.soundOn)return;try{const result=platform.sound?.(name,options);if(result?.catch)result.catch(()=>{});}catch(_){}},
   stopSound(name){try{platform.stopSound?.(name);}catch(_){}},
   stopCharge(){cancel(this._chargeSoundTimer);this._chargeSoundTimer=null;this.stopSound('charge');},
   stopSounds(){try{platform.stopSounds?.();}catch(_){}},
   start(e){if(e.touches?.length!==1){this.cancelGesture();return;}if(!this.available())return;this.clearFlight();const t=e.touches[0];if(!Number.isFinite(t.clientY))return;this._gesture={y:t.clientY,x:t.clientX||0,id:t.identifier,time:now(),previous:this.data.phase};this.setData({phase:'charging',handPose:'grip',charge:0,chargeReady:false,dragX:0,dragY:0,sky:false,hint:''});this._chargeSoundTimer=later(()=>{this._chargeSoundTimer=null;if(this._gesture)this.playSound('charge');},140);this.chargeTick();},
   chargeTick(){if(!this._gesture)return;const charge=clamp((now()-this._gesture.time)/800,0,1);this.setData({charge,chargeReady:charge>=1});if(charge<1)this._chargeTimer=later(()=>this.chargeTick(),40);else this._chargeTimer=null;},
   move(e){if(e.touches?.length!==1){this.cancelGesture();return;}const g=this._gesture;if(!g)return;const t=e.touches[0];if(t.identifier!==g.id||!Number.isFinite(t.clientY)){this.cancelGesture();return;}},
   end(e){const g=this._gesture;if(!g)return;const t=Array.from(e.changedTouches||[]).find(t=>t.identifier===g.id);if(!t||!Number.isFinite(t.clientY)){this.cancelGesture();return;}const elapsed=Math.max(0,now()-g.time);this._gesture=null;this.stopCharge();cancel(this._chargeTimer);this._chargeTimer=null;
    this.setData({phase:g.previous,charge:0,chargeReady:false,dragX:0,dragY:0});this.launch(clamp(elapsed/800,.12,1));
   },
   cancelGesture(){if(!this._gesture)return;const previous=this._gesture.previous;this._gesture=null;this.stopCharge();cancel(this._chargeTimer);this._chargeTimer=null;this.setData({phase:previous,charge:0,chargeReady:false,dragX:0,dragY:0,hint:''});},
   quickToss(){if(this.available())this.launch(.25);},
   clearFlight(){this._flightRun=(this._flightRun||0)+1;cancel(this._timer);cancel(this._impactTimer);this._timer=null;this._impactTimer=null;this.stopSound('toss');this.stopSound('land');},
   launch(power,origin={x:0,y:0}){if(!this.available()||!Number.isFinite(power))return;power=clamp(power,.12,1);const r=(platform.random||Math.random)();if(!Number.isFinite(r)||r<0||r>=1){this.setData({hint:'这次没抛起来，请再试一次。'});return;}
    const start=this.data.face==='back'?180:0,face=r<.5?'front':'back',end=(this.data.gentle?360:2160)+(face==='back'?180:0),duration=this.data.gentle?800:Math.round(1600+power*1000);
    this.clearFlight();const flightId=this._flightRun,landingAt=this.data.gentle?duration:Math.round(duration*.77);this.stopCharge();this.setData({phase:'flying',handPose:'grip',face,power,hasTossed:true,sky:false,hint:'',flightStyle:'--gentle-lift:-'+(20+power*20)+'px;--launch-x:'+origin.x+'px;--launch-y:'+origin.y+'px;--lift:-'+(25+power*25)+'vh;--duration:'+duration+'ms;--start-angle:'+start+'deg;--end-angle:'+end+'deg;'});
    this.playSound('toss',{duration:landingAt/1000});
    this._impactTimer=later(()=>{if(flightId!==this._flightRun||this.data.phase!=='flying')return;this._impactTimer=null;this.setData({phase:'result',handPose:'grip',sky:false});this.stopSound('toss');this.playSound('land');},landingAt);
   },
   imageError(){this.setData({imageFailed:true});},
   onHide(){this.clearFlight();this.cancelGesture();this.stopCharge();this.stopSounds();if(this.data.phase==='flying')this.setData({phase:'ready',face:'front',handPose:'grip',sky:false,hint:'刚才的抛掷已取消，可以重新抛。'});},
   onUnload(){this.onHide();try{platform.destroySounds?.();}catch(_){}}
  };
 };
});
