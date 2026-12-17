// Intercept only this game's two entry URLs. The loader verifies its own
// versioned assets. Never replace a usable shell with a partial hosting page.
const root=self.registration.scope,shell='velo-shell:'+root;
const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function refresh(request,store,old){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
 const options={cache:'no-store',signal:controller.signal};
 try{
  const res=await fetch(request,options);
  if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))return old||res;
  const body=await res.clone().arrayBuffer(),digest=await sha(body);
  if(old?.headers.get('x-velo-entry')===digest)return old;
  const html=new TextDecoder().decode(body);
  if(!html.includes('id="velo-loader"'))return old||res;
  const version=await fetch(root+'version.json?t='+Date.now(),options);
  if(!version.ok||(await version.json()).entry!==digest)return old||res;
  const headers=new Headers(res.headers);
  headers.delete('content-encoding');headers.delete('content-length');
  headers.set('x-velo-shell',html.includes('data-generation="2"')?'2':'1');
  headers.set('x-velo-entry',digest);
  try{await store.put(root,new Response(body,{headers}))}catch{}
  return res
 }catch{return old||Response.error()}
 finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||![root,root+'index.html'].includes(u.origin+u.pathname))return;
 let finish;
 e.waitUntil(new Promise(resolve=>{finish=resolve}));
 e.respondWith((async()=>{
  const store=await caches.open(shell);
  let old=await store.match(root);
  const expected=old?.headers.get('x-velo-entry');
  if(expected&&await sha(await old.clone().arrayBuffer())!==expected)old=null;
  const next=refresh(e.request,store,old);
  next.then(finish,finish);
  // Compatible schema-2/3 shells start immediately, even without a network.
  // A schema-1 shell still uses a network-first migration.
  if(old?.headers.get('x-velo-shell')==='2')return old;
  return next
 })().catch(()=>{finish();return fetch(e.request)}))
});
