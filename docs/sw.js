// Keeps a copy of the site's own files in this browser, so it opens without a connection. The newest version always comes first:
// the copy is only used when the network doesn't answer. It never touches the counts, Google Drive, prayer times or the usage counter.
const CACHE='qadaa-site',WAIT=5000;
const keyOf=url=>{const u=new URL(url);return u.origin+(u.pathname.replace(/index\.html$/,''))}; // ?v= and ?_= are only there to skip other caches
const mine=u=>u.origin===location.origin&&!/^\/(count|stats|cdn-cgi)\b/.test(u.pathname)&&!u.searchParams.has('_');
const good=r=>r&&r.ok&&r.type==='basic'&&!r.redirected;
async function keep(req,res){if(good(res))try{await (await caches.open(CACHE)).put(keyOf(req.url),res)}catch(e){}}
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET'||!mine(new URL(req.url)))return;
  e.respondWith((async()=>{
    const net=fetch(req).then(r=>{e.waitUntil(keep(req,r.clone()));return r}),old=await caches.match(keyOf(req.url));
    if(!old)return net;
    return Promise.race([net.catch(()=>old),new Promise(z=>setTimeout(()=>z(old),WAIT))]);
  })());
});
// The first visit loads its files before this copy exists, so the page sends their addresses.
self.addEventListener('message',e=>{
  if(!Array.isArray(e.data))return;
  e.waitUntil((async()=>{const c=await caches.open(CACHE);
    await Promise.all(e.data.map(async url=>{if(!mine(new URL(url))||await c.match(keyOf(url)))return;try{await keep({url},await fetch(url))}catch(x){}}))})());
});
