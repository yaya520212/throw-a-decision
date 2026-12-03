const bg=require('./stage-background');
module.exports=function(page){return {
 getLaunchBackground:reroll=>{
  const app=getApp();
  if(reroll||!app.launchBackground)app.launchBackground=bg.randomBackground();
  return app.launchBackground;
 },
 readBackground:()=>wx.getStorageSync(bg.KEY),writeBackground:s=>wx.setStorageSync(bg.KEY,s),stageSize:()=>{const w=wx.getWindowInfo();return {width:w.windowWidth,height:w.windowHeight};},
 chooseBackground:()=>new Promise((resolve,reject)=>wx.chooseMedia({count:1,mediaType:['image'],sourceType:['album'],sizeType:['original'],success:r=>{const f=r.tempFiles[0];if(f.size>20*1024*1024){reject(Error('请选择20MB以内的图片'));return;}wx.getImageInfo({src:f.tempFilePath,success:i=>resolve({src:i.path,width:i.width,height:i.height}),fail:e=>reject(Error(e.errMsg))});},fail:e=>e.errMsg?.includes('cancel')?resolve(null):reject(Error(e.errMsg))})),
 discardBackground:src=>{if(src?.startsWith(wx.env.USER_DATA_PATH))wx.getFileSystemManager().removeSavedFile({filePath:src,fail(){}});},
 exportBackground:(image,r)=>new Promise((resolve,reject)=>wx.createSelectorQuery().select('#background-export').fields({node:true,size:true}).exec(async result=>{try{const canvas=result?.[0]?.node;if(!canvas)throw Error('当前设备画布不可用');let width=Math.min(720,image.width),height=Math.round(width*r.height/r.width);if(height>1600){width=Math.round(width*1600/height);height=1600;}const img=canvas.createImage();await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error('图片无法打开'));img.src=image.src;});let file=null;for(let pass=0;pass<3&&!file;pass++){canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(img,r.x,r.y,r.width,r.height,0,0,width,height);for(const quality of [.84,.7,.55,.4]){const t=await new Promise((ok,no)=>wx.canvasToTempFilePath({canvas,fileType:'jpg',quality,destWidth:width,destHeight:height,success:ok,fail:no}));const stat=wx.getFileSystemManager().statSync(t.tempFilePath);if(stat.size<=250000){file=t.tempFilePath;break;}}width=Math.round(width*.8);height=Math.round(height*.8);}if(!file)throw Error('图片压缩后仍过大');wx.getFileSystemManager().saveFile({tempFilePath:file,success:s=>resolve(s.savedFilePath),fail:e=>reject(Error(e.errMsg))});}catch(e){reject(e);}}))
};};
