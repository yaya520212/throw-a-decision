(function(root,factory){if(typeof module==='object')module.exports=factory();else root.CompositionGuard=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
return function create(options){let target=null,baseline='',pending=false,queued=null,blurTimer=null;
function requestRender(){if(target)pending=true;else if(options.isEditing?.()){pending=true;options.refreshDraft?.();}else{pending=false;options.render();}}
function finish(input,abandoned){if(target!==input)return;clearTimeout(blurTimer);blurTimer=null;if(abandoned)input.value=baseline;try{options.commit(input);}finally{target=null;const repaint=pending;pending=false;if(repaint)requestRender();const action=queued;queued=null;action?.();}}
return {start(input){if(target&&target!==input)finish(target,true);target=input;baseline=input.value;pending=true;},isActive:()=>!!target,
acceptInput(event){if(event.isComposing&&!target){target=event.target;baseline=event.target.defaultValue??'';pending=true;}if(target===event.target||event.isComposing){pending=true;return false;}return true;},
requestRender,end(event){finish(event.target,false);},
action(fn){if(target){queued=fn;return false;}fn();return true;},
blur(input){if(input!==target)return;clearTimeout(blurTimer);blurTimer=setTimeout(()=>{if(target===input)finish(input,true);},0);},
abort(){clearTimeout(blurTimer);target=null;queued=null;pending=false;}};
};
});
