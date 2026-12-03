(function(root,factory){if(typeof module==='object')module.exports=factory();else root.CoinUnlocks=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// Only original, rights-cleared base skins are allowed in the runtime registry.
const FREE=['royal','kite','misty','frost','orangeCat','shiba','weather'],TIERS=[],ALL=FREE.slice();
function resolve(_cents,previous=[]){const open=new Set(FREE.concat(Array.isArray(previous)?previous.filter(id=>ALL.includes(id)):[]));return {unlockedSkins:ALL.filter(id=>open.has(id)),unlockNext:0,unlockRemaining:0};}
function threshold(id){return FREE.includes(id)?0:undefined;}
return {FREE,TIERS,ALL,resolve,threshold};
});
