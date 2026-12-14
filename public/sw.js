// Store only the application shell. Private records remain in account-specific IndexedDB.
const NAME="paperlines-shell-1";
async function refresh(){
  const r=await fetch("/portable.html",{cache:"reload",redirect:"error"});
  if(!r.ok||!(await r.clone().text()).includes('id="library-seed"'))throw Error("missing shell");
  const cache=await caches.open(NAME);
  await cache.put("/portable.html",r.clone());
  return r.clone();
}
self.addEventListener("install",e=>e.waitUntil(refresh().then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{if(e.data==="refresh")e.waitUntil(refresh().catch(()=>{}))});
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(url.pathname==="/portable.html"||req.mode==="navigate"&&url.pathname==="/"){
    event.respondWith(fetch(req).then(r=>{if(r.status>=500)throw Error();return r}).catch(async()=>await caches.match("/portable.html")||Response.error()));
  }
});
