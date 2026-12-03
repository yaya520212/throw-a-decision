(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory();else root.BindCoinGesture=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){return function(zone,page,win,doc){
let activePointer=null;
function pointerEvent(e){return {touches:[{identifier:e.pointerId,clientX:e.clientX,clientY:e.clientY}],changedTouches:[{identifier:e.pointerId,clientX:e.clientX,clientY:e.clientY}]};}
zone.addEventListener('pointerdown',e=>{if(activePointer!==null){cancelPointer();return;}if(!page.available()||e.button!==0)return;e.preventDefault();activePointer=e.pointerId;try{zone.setPointerCapture(e.pointerId);}catch(_){}page.start(pointerEvent(e));});
zone.addEventListener('pointermove',e=>{if(e.pointerId===activePointer)page.move(pointerEvent(e));});
win.addEventListener('pointerup',e=>{if(e.pointerId!==activePointer)return;activePointer=null;page.end(pointerEvent(e));if(zone.hasPointerCapture(e.pointerId))zone.releasePointerCapture(e.pointerId);});
function cancelPointer(){const pointer=activePointer;activePointer=null;try{if(pointer!==null&&zone.hasPointerCapture(pointer))zone.releasePointerCapture(pointer);}catch(_){}page.cancelGesture();}
win.addEventListener('pointerdown',e=>{if(activePointer!==null&&e.pointerId!==activePointer)cancelPointer();});
zone.addEventListener('pointercancel',e=>{if(e.pointerId===activePointer)cancelPointer();});
zone.addEventListener('lostpointercapture',e=>{if(e.pointerId===activePointer)cancelPointer();});
zone.addEventListener('contextmenu',e=>e.preventDefault());
win.addEventListener('blur',()=>{cancelPointer();page.onHide();});

doc.addEventListener('visibilitychange',()=>{if(doc.hidden){cancelPointer();page.onHide();}});
win.addEventListener('pagehide',()=>{cancelPointer();page.onUnload?.();});
};});
