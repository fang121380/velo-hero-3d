// Only intercept this game's exact shell URLs, not other resources on the host.
const root=self.registration.scope;
const shell='velo-shell:'+root;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||![root,root+'index.html'].includes(u.origin+u.pathname))return;
 let refreshDone;
 const keepAlive=new Promise(resolve=>{refreshDone=resolve});
 e.waitUntil(keepAlive);
 e.respondWith((async()=>{
  const store=await caches.open(shell);
  const old=await store.match(root);
  const refresh=(async()=>{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
   try{
    const res=await fetch(e.request,{cache:'no-store',signal:controller.signal});
    if(res.ok&&res.headers.get('content-type')?.includes('text/html')){
     const html=await res.clone().text();
     if(html.includes('id="velo-loader"')){
      const headers=new Headers(res.headers);
      headers.delete('content-encoding');headers.delete('content-length');
      headers.set('x-velo-shell',html.includes('data-generation="2"')?'2':'1');
      await store.put(root,new Response(html,{headers}));
      return res
     }
    }
    return old||res
   }catch{return old||Response.error()}
   finally{clearTimeout(timer)}
  })();
  refresh.then(refreshDone,refreshDone);
  // A cached older shell is never served ahead of a reachable current shell.
  // Existing v1 navigation remains usable during the one-time migration.
  if(old?.headers.get('x-velo-shell')==='2')return old;
  return refresh
 })().catch(()=>{refreshDone();return fetch(e.request)}))
});
