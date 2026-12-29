const CACHE='master-mebelshchik-shell-v7';
const ROOT=new URL('./',self.registration.scope).href;
const INDEX=new URL('index.html',ROOT).href;
const SHELL=[ROOT,INDEX,new URL('supabase-2.121.0.js',ROOT).href,new URL('crm-login-network.js',ROOT).href,new URL('manifest.webmanifest',ROOT).href,new URL('assets/app-icon.svg',ROOT).href,new URL('assets/app-icon-152.png',ROOT).href,new URL('assets/app-icon-167.png',ROOT).href,new URL('assets/app-icon-180.png',ROOT).href,new URL('assets/app-icon-192.png',ROOT).href,new URL('assets/app-icon-512.png',ROOT).href];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('master-mebelshchik-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(ROOT))return;
 const navigation=request.mode==='navigate';
 const main=navigation&&(url.pathname===new URL(ROOT).pathname||url.pathname===new URL(INDEX).pathname);
 const cacheKey=main?INDEX:request;
 const cacheable=navigation||/\.(?:js|css|svg|png|jpg|jpeg|webp|webmanifest)$/i.test(url.pathname);
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(request,{cache:navigation?'reload':'no-cache'});
   if(response.ok&&cacheable){try{await cache.put(cacheKey,response.clone());}catch(e){}}
   return response;
  }catch(error){
   const cached=await cache.match(cacheKey);
   if(cached)return cached;
   if(navigation)return new Response('Нет соединения. Подключитесь к интернету и откройте CRM повторно.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
   return new Response('',{status:503,statusText:'Offline'});
  }
 })());
});
