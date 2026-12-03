(function(root,factory){if(typeof module==='object')module.exports=factory();else root.PraisePlayer=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const CLIPS=['/assets/praise/praise-01.mp3','/assets/praise/praise-02.mp3','/assets/praise/praise-03.mp3','/assets/praise/praise-04.mp3','/assets/praise/praise-05.mp3','/assets/praise/praise-06.mp3','/assets/praise/praise-07.mp3','/assets/praise/praise-08.mp3'];
function create(io={},options={}){let last=-1,generation=0,muted=false,disposed=false;const random=options.random||Math.random;
function stop(){generation++;try{io.stop?.();}catch(_){}}
return {success(){if(muted||disposed)return null;stop();const raw=random(),r=Number.isFinite(raw)&&raw>=0&&raw<1?raw:0;let n=Math.floor(r*(last<0?CLIPS.length:CLIPS.length-1));if(last>=0&&n>=last)n++;last=n;const current=generation;try{const task=io.play?.(CLIPS[n],()=>!disposed&&!muted&&current===generation);task?.catch?.(()=>{});}catch(_){}return n;},stop,setMuted(value){muted=!!value;if(muted)stop();},destroy(){if(disposed)return;stop();disposed=true;try{io.destroy?.();}catch(_){}}};
}
return {CLIPS,create};
});
