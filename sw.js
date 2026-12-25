self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!(r.url.startsWith(location.origin)||r.url.includes('gstatic.com/firebasejs')))return;
e.respondWith(caches.open('k9').then(async c=>{try{const n=await fetch(r,{cache:'no-cache'});if(n.ok)c.put(r,n.clone());return n}catch(x){return await c.match(r)||Response.error()}}))});
