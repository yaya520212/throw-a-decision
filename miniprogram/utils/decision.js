(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CoinLogic=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 function initial(){return {stage:'idle',a:'',b:'',options:[],face:'a',result:'',reaction:'',suggestion:'',chosen:'',error:''};}
 function validate(a,b){a=a.trim();b=b.trim();if(!a&&!b)return {options:['去做','先不做']};if(!a||!b)return {error:'再写上另一项，就可以抛了。'};if(a===b)return {error:'这两项一样，换一个不同的选项吧。'};if(a.length>24||b.length>24)return {error:'每个选项请写在 24 字以内。'};return {options:[a,b]};}
 function transition(s,e){
  if(e.type==='RESET')return Object.assign(initial(),{a:s.a,b:s.b});
  if(e.type==='CANCEL')return s.stage==='tossing'?Object.assign(initial(),{a:s.a,b:s.b}):s;
  if(e.type==='EDIT'&&s.stage==='idle'&&(e.key==='a'||e.key==='b'))return Object.assign({},s,{[e.key]:e.value,error:''});
  if(e.type==='TOSS'&&s.stage==='idle'){
   const v=validate(s.a,s.b);if(v.error)return Object.assign({},s,{error:v.error});
   if(!Number.isFinite(e.random)||e.random<0||e.random>=1)return Object.assign({},s,{error:'这次没抛起来，请再试一次。'});
   const i=e.random<0.5?0:1;return Object.assign({},s,{stage:'tossing',options:v.options,face:i?'b':'a',result:v.options[i],error:''});
  }
  if(e.type==='LAND'&&s.stage==='tossing')return Object.assign({},s,{stage:'revealed'});
  if(e.type==='REACT'&&s.stage==='revealed'&&['pleased','disappointed','neutral'].includes(e.reaction))return Object.assign({},s,{stage:'reflection',reaction:e.reaction,suggestion:e.reaction==='neutral'?'':s.options[(s.face==='a'?0:1)^(e.reaction==='disappointed'?1:0)]});
  if(e.type==='CONFIRM'&&s.stage==='reflection'&&['a','b'].includes(e.choice))return Object.assign({},s,{stage:'done',chosen:s.options[e.choice==='a'?0:1]});
  if(e.type==='PAUSE'&&s.stage==='reflection')return Object.assign({},s,{stage:'done',chosen:''});
  return s;
 }
 return {initial,validate,transition};
});
