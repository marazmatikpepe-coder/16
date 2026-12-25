const K=window.K,{F,db,$,el,toast,run}=K,I=window.icon;
const P={file:'M6 3h8l4 4v14H6zM14 3v4h4',tasks:'M4 6l2 2 3-3M4 16l2 2 3-3M12 7h8M12 17h8',voice:'M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4',edit:'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',x:'M6 6l12 12M18 6L6 18'};
document.body.insertAdjacentHTML('beforeend','<svg hidden>'+Object.entries(P).map(([k,d])=>`<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join('')+'</svg>');
const set=(sel,n)=>{const b=document.querySelector(sel);if(b)b.innerHTML=I(n)};
set('.fab','edit');set('button[title="Поиск в чате"]','search');set('#rx','x');
// дуга вложений
const clip=$('.clip'),file=$('#file'),fan=el('div','fan');fan.hidden=true;document.body.append(fan);
[['image','Фото или видео',()=>{file.accept='image/*,video/*';file.click()}],['file','Файл',()=>{file.accept='';file.click()}],['music','Музыка',()=>{file.accept='audio/*';file.click()}],['tasks','Список задач',()=>K.tasks()],['voice','Диктовка',()=>K.dictate()]].forEach(([icon,name,f],i)=>{
  const b=el('button','liquid');b.innerHTML=I(icon)+'<small>'+name+'</small>';const a=(90-i*22.5)*Math.PI/180;
  b.style.setProperty('--x',Math.cos(a)*170+'px');b.style.setProperty('--y',-Math.sin(a)*170+'px');b.style.animationDelay=i*35+'ms';b.onclick=()=>{fan.hidden=true;f()};fan.append(b)});
clip.addEventListener('click',e=>{if(e.target===file)return;e.preventDefault();const r=clip.getBoundingClientRect();fan.style.left=r.left+'px';fan.style.top=r.top+'px';fan.hidden=!fan.hidden});
addEventListener('pointerdown',e=>{if(!fan.contains(e.target)&&!clip.contains(e.target))fan.hidden=true});
// люди: знакомые из чатов и поиск по началу username
async function find(q){
  q=q.trim().replace('@','').toLowerCase();const out=new Map();
  const chats=await F.getDocs(F.query(F.collection(db,'chats'),F.where('members','array-contains',K.me.uid)));
  for(const d of chats.docs){const v=d.data();if(v.type)continue;const id=v.members.find(x=>x!==K.me.uid);if(id&&v.names[id]?.startsWith(q))out.set(id,v.names[id])}
  if(q){const s=await F.getDocs(F.query(F.collection(db,'usernames'),F.orderBy(F.documentId()),F.startAt(q),F.endAt(q+'\uf8ff'),F.limit(10)));for(const d of s.docs)if(d.data().uid!==K.me.uid)out.set(d.data().uid,d.id)}
  return Promise.all([...out].map(async([id,name])=>({id,name,p:(await F.getDoc(F.doc(db,'users',id))).data()??{}})))}
function row(u,f){const b=el('button','person'),i=el('img',''),t=el('span','');i.src=u.p.avatar||'icon192.png';t.append(el('b','',u.p.title||u.name),el('small','','@'+u.name));b.type='button';b.append(i,t);b.onclick=()=>f(b);return b}
function live(input,box,skip,make){let v=0,timer;const go=async()=>{const my=++v;try{const users=await find(input.value);if(my===v)box.replaceChildren(...users.filter(u=>!skip.includes(u.id)).map(make))}catch(e){toast(e.code||e.message)}};
  input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(go,300)});return go}
K.picker=(skip=[])=>{const w=el('div','picker'),q=el('input',''),box=el('div','people');q.placeholder='Поиск людей';w.picked={};w.append(q,box);
  live(q,box,skip,u=>{const b=row(u,()=>{u.id in w.picked?delete w.picked[u.id]:w.picked[u.id]=u.name;b.classList.toggle('sel',u.id in w.picked)});b.classList.toggle('sel',u.id in w.picked);return b})();return w};
// единый поиск: чаты, люди, сообщения
const q=$('#q'),people=el('div','people'),all=el('button','all','Искать в сообщениях'),wrap=el('div','found');q.placeholder='Поиск';wrap.hidden=true;wrap.append(people,all);$('#list').after(wrap);
live(q,people,[],u=>row(u,()=>{q.value='';wrap.hidden=true;K.filter();K.open(u.id,u.name)}));
q.addEventListener('input',()=>wrap.hidden=!q.value.trim());all.onclick=()=>K.searchAll(q.value);
// свой видеоплеер вместо браузерного
const render=K.render;
K.render=(m,d)=>{const n=render(m,d);if(m.type!=='video'||n.tagName!=='VIDEO')return n;n.controls=false;
  const w=el('span','player'),b=el('button',''),bar=el('input','');b.innerHTML=I('play');bar.type='range';bar.value=0;bar.max=1000;
  n.onclick=b.onclick=()=>n.paused?n.play():n.pause();n.onplay=()=>w.classList.add('on');n.onpause=()=>w.classList.remove('on');
  n.ontimeupdate=()=>bar.value=n.currentTime/n.duration*1000||0;bar.oninput=()=>n.currentTime=bar.value/1000*n.duration;w.append(n,b,bar);return w};
// меню в шапке списка вместо трёх отдельных кнопок
const head=$('#theme').parentNode,more=el('button','more'),pop=el('div','pop');
more.innerHTML='<svg class="i" viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/></svg>';more.title='Меню';head.append(more);pop.hidden=true;document.body.append(pop);
for(const [icon,name,target] of [['edit','Мой профиль','#me'],['moon','Тема','#theme'],['image','Обои','#wall'],['exit','Выйти','aside .out']]){
  const src=$(target),b=el('button','');b.innerHTML=I(icon)+'<span>'+name+'</span>';b.onclick=()=>{pop.hidden=true;src.click()};pop.append(b)}
more.onclick=()=>{const r=more.getBoundingClientRect();pop.style.top=r.bottom+6+'px';pop.style.left=Math.max(8,r.right-210)+'px';pop.hidden=!pop.hidden};
addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&!more.contains(e.target))pop.hidden=true});
