// Only handle this project's pages and install assets, never the Sheets feeds.
const root=self.registration.scope
const cacheName='heute-geboren-v1:'+root
const assets=['','pwa/manifest.webmanifest','pwa/180.png','pwa/192.png','pwa/512.png','pwa/mask.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cacheName)
 await c.addAll(assets.map(path=>new Request(root+path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(root))return
 const path=req.url.slice(root.length).split('?')[0]
 const legacy=['pwa/','pwa/index.html','pwa'].includes(path)
 const home=legacy||path===''||path==='index.html'
 if(home?req.mode!=='navigate':!assets.includes(path))return
 const key=home?root:root+path
 const response=fetch(req,{cache:'no-cache'})
 const cache=caches.open(cacheName)
 event.waitUntil(response.then(async r=>{
  if(r.status===200&&!legacy&&!r.redirected&&(!home||r.headers.get('content-type')?.includes('text/html')))
   {const copy=r.clone();await (await cache).put(key,copy)}
 }).catch(()=>{}))
 event.respondWith((async()=>{
  let r
  try{r=await response;if(r.status<500)return r}catch{}
  if(legacy)return Response.redirect(root+new URL(req.url).search,302)
  return await (await cache).match(key)||r||Response.error()
 })())
})
