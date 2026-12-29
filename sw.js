const prefix='liora:'+self.registration.scope+':',name=prefix+'07ca79f17c9fb3b';
const files=["assets/0b940818b0a6572c.webp", "assets/0ee4a03dab4a3c3e.webp", "assets/128e9ecd20d437bc.webp", "assets/16ea70e1913da950.webp", "assets/17d014b5d3671d72.webp", "assets/1b8a97cfa5df52fb.webp", "assets/1bbd8ce85751ef97.webp", "assets/1de41fc481df04bd.webp", "assets/200069a393f14dd0.webp", "assets/20961270de854d06.webp", "assets/219ff7f03800bf30.webp", "assets/26e15c0bef334671.webp", "assets/2c5e3bfc1877cfe7.webp", "assets/32b1c1f4db7e4724.webp", "assets/330d1d9210051155.webp", "assets/386c818e62bef9cf.webp", "assets/3d4b760ea90fe993.webp", "assets/468475bfea11c5e9.webp", "assets/46f0ec0fb99d1bc4.webp", "assets/49dd6f4d33d6e6d9.webp", "assets/501ce51a7f109eeb.webp", "assets/52d713141d4eb5f1.webp", "assets/63ee306a22317878.webp", "assets/6a7c0a713d437c5d.webp", "assets/6e21a07e7e233983.webp", "assets/74b9c034162fd931.webp", "assets/7e372a36498ade5e.webp", "assets/81ac7d8f23ceb946.webp", "assets/8676ec6be3bc0b1a.webp", "assets/91a147c1cee902bf.webp", "assets/92c44db743ced7bf.webp", "assets/957a466530e2786f.webp", "assets/9fe697708502083d.webp", "assets/a7a74034a3b93606.webp", "assets/a851b4ec9984ecd9.webp", "assets/atlas-a15bea18e4da0675.mp3", "assets/b57963df1671d8a5.webp", "assets/b672474566646ce5.webp", "assets/b717d5fb3ea12beb.webp", "assets/ba18f83c74c15830.webp", "assets/bb891726b2710684.webp", "assets/bbaa4218afe921e3.webp", "assets/bbaa429c387c8494.webp", "assets/bbe6d234212c723a.webp", "assets/block-5c89e29e1208e691.mp3", "assets/boss-6c826c91509825fd.mp3", "assets/c002377dc2f9ff49.mp3", "assets/c0bff018666002b0.webp", "assets/c1808226676c1260.webp", "assets/c1941a823e5c1655.webp", "assets/c7ebe84a49f8b355.webp", "assets/c84b2434d86b26b5.webp", "assets/cd769ac97ae185d6.webp", "assets/cf62a25eb38f9dd5.webp", "assets/d17ade4a049fb9d8.webp", "assets/d3799016e8f6a327.webp", "assets/d4bc65b7d975d41f.webp", "assets/d63192e1efd07321.webp", "assets/d8d8a15ade732cb4.webp", "assets/e0be32263c017ef6.webp", "assets/e2902d1cb647bdbb.webp", "assets/e2b3b8c7c4e7f855.webp", "assets/e2c4a2f6214e2f54.webp", "assets/e2d486b9fac08011.webp", "assets/e3191879026750a9.webp", "assets/e43da04e419a397f.webp", "assets/e97be4bf09bc1c5b.webp", "assets/ea6e7532a9e98543.webp", "assets/ebd2d1d8361650d1.webp", "assets/ec91313020b9e156.webp", "assets/ec9396979c97ddae.webp", "assets/f149210e327b84e8.webp", "assets/f4149f08a0c62838.ttf", "assets/f5973ac55d3da975.webp", "assets/fabfe94ac59e1e04.webp", "assets/fcb3547c55c34135.webp", "assets/fec9f2a87e0652fd.webp", "assets/ff197994555a9409.webp", "assets/field-c16330db480b4bc0.mp3", "assets/loss-5bdd38e867228587.mp3", "assets/magic-156a19be5e99b185.mp3", "assets/strike-c7f98c8d5719ffd6.mp3", "assets/win-bb79986d8b08bb6d.mp3", "catalog.js", "game.js", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "pixel-id.js", "pixel-sdk.js", "pwa.js", "style.css"].map(path=>new URL(path,self.registration.scope).href);
const paths=new Set(files);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(name);
 try{
  for(let n=0;n<files.length;n+=5)await cache.addAll(files.slice(n,n+5).map(url=>new Request(url,{cache:'reload'})));
 }catch(err){await caches.delete(name);throw err}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);url.search='';url.hash='';
 if(url.href===self.registration.scope)url.pathname+='index.html';
 if(!paths.has(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(name),hit=await cache.match(url.href);
  if(!hit)return fetch(req);
  const range=req.headers.get('range');
  if(!range)return hit;
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range);
  if(!match)return fetch(req);
  const bytes=await hit.arrayBuffer(),total=bytes.byteLength;
  const start=match[1]?Number(match[1]):Math.max(0,total-Number(match[2]));
  const end=match[1]&&match[2]?Math.min(total-1,Number(match[2])):total-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':hit.headers.get('Content-Type'),'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+total,'Accept-Ranges':'bytes'}})
 })())
});
