let model
onmessage=async({data:frame})=>{
 try{
  if(!model){
   const {loadTracker}=await import('./vision-loader.mjs')
   model=await loadTracker(progress=>postMessage({progress}))
   postMessage('ready')
  }else{
   const found=model.detectForVideo(frame,performance.now())
   postMessage({landmarks:found.landmarks,world:found.worldLandmarks})
  }
 }catch(e){postMessage({error:String(e.message||e)})}
 finally{frame?.close()}
}
