(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./decision'));else root.CoinPage=factory(root.CoinLogic);})(typeof globalThis!=='undefined'?globalThis:this,function(logic){
 return function createPage(platform){
  return {
   data:Object.assign(logic.initial(),{gentle:false,imageFailed:false}),
   dispatch(event){const next=logic.transition(this.data,event);if(next!==this.data)this.setData(next);},
   edit(e){this.dispatch({type:'EDIT',key:e.currentTarget.dataset.key,value:e.detail.value});},
   toggleMotion(){if(this.data.stage!=='tossing')this.setData({gentle:!this.data.gentle});},
   imageError(){this.setData({imageFailed:true});},
   toss(){if(this.data.stage!=='idle')return;this.dispatch({type:'TOSS',random:Math.random()});if(this.data.stage!=='tossing')return;
    this._timer=setTimeout(()=>{this._timer=null;this.dispatch({type:'LAND'});if(!this.data.gentle&&platform.vibrate)platform.vibrate();},2200);
   },
   react(e){this.dispatch({type:'REACT',reaction:e.currentTarget.dataset.reaction});},
   confirm(e){this.dispatch({type:'CONFIRM',choice:e.currentTarget.dataset.choice});},
   pause(){this.dispatch({type:'PAUSE'});},
   reset(){clearTimeout(this._timer);this._timer=null;this.dispatch({type:'RESET'});},
   onHide(){clearTimeout(this._timer);this._timer=null;this.dispatch({type:'CANCEL'});},
   onUnload(){clearTimeout(this._timer);this._timer=null;},
  };
 };
});
