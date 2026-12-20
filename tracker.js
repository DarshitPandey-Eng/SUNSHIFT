let model
onmessage=async ({data:frame})=>{
 try{
  if(!model){
   const {HandLandmarker,FilesetResolver}=await import('./vision/vision_bundle.mjs')
   model=await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(new URL('./vision/',location).href.slice(0,-1)),{
    baseOptions:{modelAssetPath:new URL('./vision/hand_landmarker.task',location).href},
    runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minTrackingConfidence:.55})
   postMessage('ready')
  }else postMessage(model.detectForVideo(frame,performance.now()).landmarks)
 }catch(e){postMessage(String(e))}
 finally{frame?.close()}
}
