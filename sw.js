// © 2026 Tristan Zanchi — tous droits réservés. Service worker de Noteline.
// - Pages : réseau d'abord (dernière version), copie de secours hors ligne.
// - Partage Android : reçoit les fichiers audio envoyés par « Partager › Noteline ».
// - Requêtes vers d'autres sites (Gemini) : jamais interceptées.
const CACHE='noteline-v4';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!=='noteline-share').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 if(req.method==='POST'&&url.searchParams.has('share')){
  e.respondWith((async()=>{
   try{const fd=await req.formData(),files=fd.getAll('audio').filter(f=>f&&f.size),c=await caches.open('noteline-share');let i=0;
    for(const f of files)await c.put('./__partage__/'+Date.now()+'-'+(i++),new Response(f,{headers:{'Content-Type':f.type||'audio/mp4','X-Name':encodeURIComponent(f.name||'Enregistrement partagé')}}));
    return Response.redirect('./?partage='+i,303)}
   catch(err){return Response.redirect('./',303)}
  })());return;
 }
 if(req.method!=='GET')return;
 if(req.mode==='navigate'||/\/(index\.html)?$/.test(url.pathname)){
  e.respondWith(fetch(url.origin+url.pathname,{cache:'no-store'}).then(r=>{if(r&&r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(url.origin+url.pathname,copy)).catch(()=>{})}return r}).catch(()=>caches.match(url.origin+url.pathname).then(r=>r||caches.match('./index.html'))));
  return;
 }
 e.respondWith(caches.match(req).then(r=>r||fetch(req)));
});
