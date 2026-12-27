const name7='sunshift-velocity-7.0'
const files=["afterglow.js", "cabin.js", "cars.js", "controls.js", "drivers.js", "effects.js", "game.js", "gates.js", "hand_landmarker.task.bin", "handling.js", "index.html", "landmarks.js", "overdrive.js", "pedals.js", "precision.js", "progression.js", "review.js", "road.js", "routes.js", "skills.js", "steering.js", "style.css", "three.min.js", "tour.css", "tour.js", "tracker.js", "traffic.js", "velocity.js", "vision-loader.mjs", "vision_bundle.mjs", "vision_wasm_internal.js", "vision_wasm_internal.wasm.bin", "vision_wasm_nosimd_internal.js", "vision_wasm_nosimd_internal.wasm.bin", "wheel.js"]
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const store=await caches.open(name7)
 await store.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url),root=new URL(self.registration.scope)
 if(e.request.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return
 const path=url.pathname.slice(root.pathname.length)||'index.html'
 if(!files.includes(path))return
 e.respondWith(fetch(e.request).catch(async()=>{
  const cache=await caches.open(name7)
  return await cache.match(new URL(path,root))||Response.error()
 }))
})
