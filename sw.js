/* Install support only: never cache saves, user audio, GLBs, or remote URLs. */
const CACHE='naruto-arena-v4-install-1';
const scope=new URL(self.registration.scope);
const shell=new URL('./',scope).href;
const entry=new URL('index.html',scope).href;
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([new URL('arena-icon.svg',scope).href,new URL('manifest.webmanifest',scope).href])));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('naruto-arena-v4-install-')&&k!==CACHE).map(k=>caches.delete(k)))));
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 if(request.mode==='navigate'&&(url.href===shell||url.href===entry)){
  // No stale playable HTML: online game must match the deployed script versions.
  event.respondWith(fetch(request).catch(()=>new Response('<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>Naruto Auto Arena</title><body style="background:#132830;color:#ffe4ac;font:18px system-ui;padding:30px;text-align:center"><h1>Naruto Auto Arena</h1><p>Для загрузки игры нужно подключение к интернету. Сохранения на устройстве не удалены.</p><button onclick="location.reload()" style="padding:14px">Повторить</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8'}})));return
 }
 if([new URL('arena-icon.svg',scope).href,new URL('manifest.webmanifest',scope).href].includes(url.href))event.respondWith(fetch(request).catch(()=>caches.match(request)))
});
