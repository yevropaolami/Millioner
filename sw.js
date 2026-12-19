/* YEVROPA OLAMI MILLIONER service worker.
   Big question files are cache-first: they are downloaded once per release (when this file changes),
   so the game opens fast and does not re-download megabytes on every launch.
   The page itself is network-first with a timeout, so new releases still reach players. */
const CACHE='yom-v454';
const YOM_REL=367;
const DATA=/\/(questions(-extra|-din)?|pack-[a-z_]+)\.js$/;
const SHELL=['./','index.html','questions.js','questions-extra.js','questions-din.js','questions-din2.js','questions-din2b.js','questions-din3.js','manifest.webmanifest','icon-192.png','icon-512.png','favicon.png','apple-touch-icon.png','icon-maskable-512.png','privacy.html'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>fetch(u,{cache:'reload'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const keys=await caches.keys();const old=keys.filter(x=>x!==CACHE);
  await Promise.all(old.map(x=>caches.delete(x)));
  await self.clients.claim();
  if(old.length){const cs=await self.clients.matchAll({type:'window'});cs.forEach(c=>{try{c.navigate(c.url)}catch(_){}})}
})())});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
function put(r,res){if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url); if(u.origin!==location.origin)return;
  if(DATA.test(u.pathname)&&!u.search){
    e.respondWith(caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true})).then(hit=>hit||fetch(r,{cache:'reload'}).then(res=>put(r,res))));
    return;
  }
  const nav=r.mode==='navigate'||/\.html?$|\/$/.test(u.pathname)||/\.js$/.test(u.pathname)||u.pathname.endsWith('.webmanifest');
  const net=fetch(r,{cache:nav?'no-store':'no-cache'}).then(res=>put(r,res));
  const fallback=()=>caches.match(r,{ignoreSearch:true}).then(hit=>hit||(r.mode==='navigate'?caches.match('index.html'):Response.error()));
  if(r.mode==='navigate'){
    /* slow network: after 4 s show the saved copy instead of a frozen white screen */
    e.respondWith(new Promise(res=>{let done=false;
      const t=setTimeout(()=>{caches.match(r,{ignoreSearch:true}).then(h=>h||caches.match('index.html')).then(h=>{if(h&&!done){done=true;res(h)}})},4000);
      net.then(x=>{if(!done){done=true;clearTimeout(t);res(x)}}).catch(()=>fallback().then(x=>{if(!done){done=true;clearTimeout(t);res(x)}}));
    }));
    return;
  }
  e.respondWith(net.catch(fallback));
});
