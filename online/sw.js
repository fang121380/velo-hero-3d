// Only intercept navigations into this game's own directory.
const root=self.registration.scope;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||![root,root+'index.html'].includes(u.origin+u.pathname))return;
 e.respondWith((async()=>{
  const store=await caches.open('velo-shell:'+root);
  try{
   const res=await fetch(e.request,{cache:'no-store'});
   if(res.ok&&res.headers.get('content-type')?.includes('text/html')){
    const copy=res.clone();
    if((await copy.text()).includes('id="velo-loader"'))await store.put(root,res.clone());
    return res
   }
   return await store.match(root)||res
  }catch{return await store.match(root)||Response.error()}
 })())
});
