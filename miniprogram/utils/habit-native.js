const core=require('./habit-store');
module.exports=function(initial){
 const create=require('./habit-controller');
 let voice=null,createVoice=null;const praise=require('./praise-player').create({play(src){if(!voice){voice=wx.createInnerAudioContext();voice.obeyMuteSwitch=false;voice.volume=1;voice.onError(()=>{});}voice.src=src;voice.play();},stop(){voice?.stop();},destroy(){voice?.destroy();voice=null;}});
 function createSound(kind){try{if(!createVoice){createVoice=wx.createInnerAudioContext();createVoice.obeyMuteSwitch=false;createVoice.volume=1;createVoice.onError(()=>{});}createVoice.src=kind==='task'?'/assets/sounds/task-like-me.mp3':'/assets/sounds/habit-remember.mp3';createVoice.play();}catch(_){}}
 const page=create({read:()=>wx.getStorageSync(core.KEY),write:s=>wx.setStorageSync(core.KEY,s),navigate:tab=>wx.redirectTo({url:tab==='coin'?'/pages/index/index':tab==='turn'?'/pages/turn-page/turn-page':tab==='focus'?'/pages/focus/focus':'/pages/habits/habits'}),
 chooseImage:()=>new Promise((resolve,reject)=>wx.chooseMedia({count:1,mediaType:['image'],sourceType:['album'],sizeType:['compressed'],success:r=>wx.getFileSystemManager().saveFile({tempFilePath:r.tempFiles[0].tempFilePath,success:s=>resolve(s.savedFilePath),fail:e=>reject(Error(e.errMsg))}),fail:e=>{if(e.errMsg?.includes('cancel'))resolve(null);else reject(Error(e.errMsg));}})),
 sound:()=>praise.success(),createSound,stopSound:()=>{praise.stop();try{createVoice?.stop();}catch(_){}},setMuted:m=>praise.setMuted(m),destroySound:()=>{praise.destroy();try{createVoice?.destroy();createVoice=null;}catch(_){}},
 },initial);
 const menu=wx.getMenuButtonBoundingClientRect?.();
 if(menu?.bottom)page.data.headerStyle='padding-top:'+(menu.bottom+10)+'px;';
 delete page.setData;
 return page;
};
