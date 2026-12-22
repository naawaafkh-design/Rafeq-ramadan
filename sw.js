const APP='rm-app-v1',AUDIO='rm-audio';
const HOSTS=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','./index.html'])))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>e.waitUntil(caches.open(APP).then(c=>Promise.all((e.data||[]).map(u=>c.add(u).catch(()=>{}))))));
async function audio(req){
  const hit=await (await caches.open(AUDIO)).match(req.url);
  if(!hit)return fetch(req);
  const range=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
  if(!range)return hit;
  const blob=await hit.blob(),size=blob.size;
  const start=range[1]?+range[1]:size-+range[2],end=range[1]&&range[2]?Math.min(+range[2],size-1):size-1;
  return new Response(blob.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
}
async function app(req,fresh){
  const c=await caches.open(APP);
  if(!fresh){const hit=await c.match(req);if(hit)return hit}
  try{const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}
  catch(e){const hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;throw e}
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.hostname==='everyayah.com')e.respondWith(audio(e.request));
  else if(u.origin===location.origin)e.respondWith(app(e.request,true));
  else if(HOSTS.includes(u.hostname))e.respondWith(app(e.request,false));
});
