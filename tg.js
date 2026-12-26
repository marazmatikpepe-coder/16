import {upload,host,audioToVideo} from './media.js';
const K=window.K,{F,db,$,el,toast,run}=K,I=window.icon,d=$('#dlg'),mouse=matchMedia('(pointer:fine)');
const clamp=(v,max)=>Math.max(8,Math.min(v,max-8));
const P={menu:'M4 6h16M4 12h16M4 18h16',dots:'M12 5h.01M12 12h.01M12 19h.01',horn:'M3 10v4h4l10 5V5L7 10zM20 9v6',group:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20c0-8 12-8 12 0M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',user:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-9 16-9 16 0',camera:'M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6',info:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 8h.01',reply:'M10 6 4 12l6 6M4 12h10a6 6 0 0 1 6 6',fwd:'M14 6l6 6-6 6M20 12H10a6 6 0 0 0-6 6',copy:'M8 8h12v12H8zM16 4H4v12',pin:'M9 3h6l-1 7 4 4H6l4-4zM12 14v7',trash:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',bell:'M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4',folder:'M3 6h6l2 2h10v11H3z'};
document.body.insertAdjacentHTML('beforeend','<svg hidden>'+Object.entries(P).map(([k,v])=>`<symbol id="i-${k}" viewBox="0 0 24 24"><path d="${v}"/></symbol>`).join('')+'</svg>');
window.ava=n=>{n=String(n||'?');return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><path fill="hsl(${n.charCodeAt(0)*47%360} 55% 48%)" d="M0 0h2v2H0z"/><text x="1" y="1.33" font-size=".95" font-family="sans-serif" fill="#fff" text-anchor="middle">${[...n][0].toUpperCase().replace(/[<&]/,'?')}</text></svg>`)};
const btn=(icon,text,f,c='')=>{const b=el('button',c);b.type='button';b.innerHTML=I(icon);if(text)b.append(el('span','',text));b.onclick=f;return b};

// всплывающее меню
const pop=el('div','pop');pop.hidden=true;document.body.append(pop);let anchor;
function menuAt(a,items){if(!pop.hidden&&anchor===a)return hide();hide();anchor=a;
  pop.replaceChildren(...items.map(([i,t,f])=>btn(i,t,e=>{hide();f(e)})));pop.hidden=false;
  const r=a.getBoundingClientRect();pop.style.left=clamp(r.right-pop.offsetWidth,innerWidth-pop.offsetWidth)+'px';
  pop.style.top=(r.top>innerHeight/2?r.top-pop.offsetHeight-10:r.bottom+8)+'px'}
function hide(){pop.hidden=true;if(anchor===fab)fab.innerHTML=I('edit')}
addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&!anchor?.contains(e.target))hide()});

// экраны в левой колонке, как в Telegram
const scr=el('div','screen');scr.hidden=true;$('aside').append(scr);
function screen(title,...nodes){const h=el('header','');h.append(btn('back','',()=>scr.hidden=true),el('b','',title));scr.replaceChildren(h,...nodes.filter(Boolean));scr.hidden=false}
const field=(ph,v='')=>{const i=el('input','field');i.placeholder=ph;i.value=v;i.maxLength=ph.startsWith('Им')?60:200;return i};
function photo(src){const l=el('label','photo'),i=el('input','');l.innerHTML=I('camera');i.type='file';i.accept='image/*';i.hidden=true;l.append(i);
  const show=u=>{l.style.backgroundImage=`url("${u}")`};if(src)show(src);
  i.onchange=run(async()=>{const m=await createImageBitmap(i.files[0]),s=Math.min(m.width,m.height),c=document.createElement('canvas');c.width=c.height=192;c.getContext('2d').drawImage(m,(m.width-s)/2,(m.height-s)/2,s,s,0,0,192,192);l.value=await host(c.toDataURL('image/webp',.8));show(l.value)});return l}
function create(type){const g=type==='group',pic=photo(),t=field(g?'Имя группы':'Имя канала'),a=g?null:field('Описание (необязательно)');
  screen(g?'Создать группу':'Создать канал',pic,t,a,a&&el('small','hint','Можете указать дополнительное описание канала.'),btn('send','',()=>{
    const title=t.value.trim();if(!title)return toast('Введите название');
    members(type,{title,...(a?.value.trim()&&{about:a.value.trim()}),...(pic.value&&{avatar:pic.value})})},'round-next'))}
function members(type,extra){const who=K.picker();
  screen(type==='group'?'Добавить участников':'Добавить подписчиков',who,btn('check','',run(async()=>{
    const names={[K.me.uid]:K.me.name,...who.picked},ref=F.doc(F.collection(db,'chats')),data={type,...extra,owner:K.me.uid,admins:[K.me.uid],members:Object.keys(names),names};
    await F.setDoc(ref,{...data,at:F.serverTimestamp(),last:type==='group'?'Группа создана':'Канал создан'});scr.hidden=true;K.open(null,data.title,{id:ref.id,...data})}),'round-next'))}
function contacts(){const who=K.picker();who.addEventListener('click',()=>{const [u]=Object.entries(who.picked);if(u){scr.hidden=true;K.open(...u)}});screen('Новое сообщение',who)}

// шапки
const burger=btn('menu','',()=>menuAt(burger,[['user','Мой профиль',()=>$('#me').click()],['moon','Тема',()=>$('#theme').click()],['image','Обои',()=>$('#wall').click()],['exit','Выйти',()=>$('aside .out').click()]]));$('aside>header').prepend(burger);
const fab=$('.fab');fab.onclick=()=>{menuAt(fab,[['horn','Создать канал',()=>create('channel')],['group','Создать группу',()=>create('group')],['user','Новое сообщение',contacts]]);if(!pop.hidden)fab.innerHTML=I('x')};
const dots=btn('dots','',()=>menuAt(dots,[
  ['info','Информация',()=>$('#peer').click()],
  ['search','Поиск в чате',()=>$('button[title="Поиск в чате"]').click()],
  ...($('#calls').hidden?[]:[['video','Видеозвонок',()=>$('#vcall').click()]]),
  ['bell','Уведомления, папки, закрепить',()=>{const r=dots.getBoundingClientRect();$(`#list li[data-id="${K.cid}"]`)?.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:r.right-260,clientY:r.bottom}))}],
  ['exit','Закрыть чат',()=>$('#back').click()]]));
$('#chat>header').append(dots);

// меню чата и сообщения: у курсора и со значками
$('#list').addEventListener('click',()=>scr.hidden=true);
$('#list').addEventListener('contextmenu',e=>{if(!mouse.matches||!d.open)return;d.classList.add('ctx');d.style.left=clamp(e.clientX,innerWidth-d.offsetWidth)+'px';d.style.top=clamp(e.clientY,innerHeight-d.offsetHeight)+'px'});
d.addEventListener('close',()=>{d.classList.remove('ctx','side','sendbox');d.style.left=d.style.top=''});
d.addEventListener('pointerdown',e=>{if(pop.contains(e.target))return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});
const ICONS={'Ответить':'reply','Копировать':'copy','Изменить':'edit','Закрепить':'pin','Открепить':'pin','Переслать':'fwd','Выбрать':'check','Удалить у всех':'trash','Удалить у меня':'trash','Убрать из списка':'trash','Выключить уведомления':'bell','Включить уведомления':'bell','Пометить непрочитанным':'check'};
for(const box of [d])new MutationObserver(()=>box.querySelectorAll('button').forEach(b=>{const k=ICONS[b.textContent];if(k&&!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',I(k))})).observe(box,{childList:true,subtree:true});

// окно отправки, как «N фотографий» в Telegram
document.querySelector('#i-menu').insertAdjacentHTML('afterend','<symbol id="i-music" viewBox="0 0 24 24"><path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/></symbol>');
const input=$('#file'),single=input.onchange;input.multiple=true;
const read=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>r.result.length>900000?no(new Error('Файл не загрузился: хранилище недоступно, а для отправки напрямую он слишком большой')):ok(r.result);r.onerror=no;r.readAsDataURL(b)});
const shrink=async(f,max)=>{const m=await createImageBitmap(f),k=Math.min(1,max/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);return new Promise(ok=>c.toBlob(ok,'image/webp',.85))};
const store=async(f,small=f)=>{try{return await upload(small)}catch(e){console.warn(e);return read(small===f?f:await shrink(f,1000))}};
const asFile=async(f,to,peer,text=f.name)=>K.push({type:'file',url:await store(f),text},'📎 '+f.name,to,peer);
function album(files){let hd=false,spoiler=false;const to=K.cid,peer=K.peer,head=el('header',''),title=el('b',''),grid=el('div','album'),cap=field('Добавить подпись...'),bar=el('div','capbar');
  const draw=()=>{title.textContent=files.length===1?'1 фотография':'Фотографий: '+files.length;grid.replaceChildren(...files.map(f=>{const i=el('img',spoiler?'spoiler':'');i.src=URL.createObjectURL(f);return i}))};
  const send=async raw=>{d.close();const text=cap.value.trim();
    for(const [n,f] of files.entries()){const t=n?'':text;
      if(raw)await asFile(f,to,peer,t||f.name);
      else K.push({type:'image',url:await store(f,f.type==='image/gif'?f:new File([await shrink(f,hd?2560:1280)],'photo.webp',{type:'image/webp'})),...(t&&{text:t}),...(spoiler&&{spoiler})},'🖼 '+(t||'Фото'),to,peer)}};
  const more=btn('dots','',()=>menuAt(more,[
    ['image','Добавить',()=>{const i=el('input','');i.type='file';i.accept='image/*';i.multiple=true;i.onchange=()=>{files.push(...i.files);draw()};i.click()}],
    ['file','Отправить все без сжатия',run(()=>send(true))],
    ['check',hd?'Обычное качество':'Отправить в HD-качестве',()=>{hd=!hd}],
    ['moon',spoiler?'Убрать спойлер':'Скрыть под спойлер',()=>{spoiler=!spoiler;draw()}]]));
  head.append(btn('x','',()=>d.close()),title,more);bar.append(cap,btn('send','',run(()=>send(false)),'go'));
  cap.onkeydown=e=>{if(e.key==='Enter')run(()=>send(false))()};
  d.classList.add('sendbox');d.replaceChildren(head,grid,bar);d.append(pop);draw();d.showModal()}
d.addEventListener('close',()=>{hide();document.body.append(pop)});
input.onchange=run(async e=>{const files=[...input.files];if(!files.length)return;
  if(input.accept&&files.every(f=>f.type.startsWith('image/'))){input.value='';return album(files)}
  if(files.length===1&&input.accept.startsWith('image'))return single(e);
  input.value='';const to=K.cid,peer=K.peer;for(const f of files){
    if(input.accept==='audio/*')try{toast('Готовлю аудио: займёт столько же, сколько длится трек');const [v,dur]=await audioToVideo(f);K.push({type:'audio',url:await upload(v),dur,text:f.name},'🎵 '+f.name,to,peer);continue}catch(e){console.warn(e)}
    await asFile(f,to,peer)}});
const render=K.render;
K.render=(m,doc)=>{
  if(m.type==='audio'){const w=document.createDocumentFragment();w.append(el('div','',m.text),render({...m,type:'voice'},doc));return w}
  const n=render(m,doc);if(m.type!=='image')return n;
  if(m.spoiler){n.classList.add('spoiler');n.addEventListener('click',e=>{if(n.classList.contains('spoiler')){e.stopImmediatePropagation();n.classList.remove('spoiler')}},true)}
  if(!m.text)return n;const w=document.createDocumentFragment();w.append(n,el('div','',m.text));return w};

// панель «Информация»
const panel=el('div','infop');panel.hidden=true;document.body.append(panel);
const shut=()=>{panel.hidden=true;$('#app').classList.remove('info-open')};
const manage=$('#peer').onclick;
let tab,seq=0;
const hd=$('#chat>header'),hl=el('div','hl'),hr=el('div','hr');hl.append($('#back'),$('#pava'),$('#chat>header .who'));hr.append(...hd.children);hd.append(hl,hr);
const line=(icon,text,label)=>{const r=el('div','irow'),t=el('span','');r.innerHTML=I(icon);t.append(el('b','',text),el('small','',label));r.append(t);return r};
function draw(id,peer,c,p,all,muted,loading){
  const head=el('header',''),img=el('img','big-ava');img.src=$('#pava').src;head.append(btn('x','',shut),el('b','','Информация'));
  if(c?.type)head.append(btn('edit','',()=>manage(),'end'));
  const bell=btn('bell','Уведомления',run(async()=>{muted=!muted;bell.classList.toggle('on',!muted);await F.setDoc(F.doc(db,'users',K.me.uid,'prefs','chats'),{mute:muted?F.arrayUnion(id):F.arrayRemove(id)},{merge:true})}),'irow toggle'+(muted?'':' on'));
  const box=el('div','card2'),about=p.about||c?.about;
  if(peer&&p.name)box.append(line('user','@'+p.name,'Имя пользователя'));
  if(about)box.append(line('info',about,peer?'О себе':'Описание'));
  box.append(bell);
  const tabs=el('nav','itabs'),body=el('div',''),list=[];
  if(c?.type)list.push(['Участники',false,null]);
  list.push(['Медиа',true,x=>['image','video'].includes(x.type)],['Файлы',false,x=>x.type==='file'],['Ссылки',false,x=>!x.type&&/https?:\/\/\S/.test(x.text||'')],['Голосовые',false,x=>['voice','round','audio'].includes(x.type)]);
  const item=(x,media)=>{if(x.type==='round'){const r=el('div','vrow'),v=el('video','');v.src=x.url;v.preload='metadata';v.playsInline=true;r.append(v,el('span','','Видеосообщение · '+window.clock(x.dur||0)));r.onclick=()=>v.paused?v.play():v.pause();return r}
    if(!media){if(x.type)return K.render(x);const url=x.text.match(/https?:\/\/\S+/)[0],a=el('a','',url);a.href=url;a.target='_blank';a.rel='noopener';return a}
    const n=el(x.type==='image'?'img':'video','');n.src=x.url;if(x.spoiler)n.className='spoiler';
    n.onclick=()=>{const big=n.cloneNode();big.className='';big.controls=true;d.replaceChildren(big);d.showModal()};return n};
  const show=([name,media,test],b)=>{tab=name;tabs.querySelector('.on')?.classList.remove('on');b.classList.add('on');body.className=media?'igrid':'ilist';
    const found=test?all.filter(test).map(x=>item(x,media)):c.members.map(m=>line('user','@'+(c.names[m]??'?'),m===c.owner?'владелец':c.admins.includes(m)?'администратор':'участник'));
    body.replaceChildren(...(found.length?found:[el('small','hint',loading?'Загрузка…':'Здесь пока пусто')]))};
  list.forEach((t,i)=>{const b=el('button','',t[0]);b.onclick=()=>show(t,b);tabs.append(b);if(t[0]===tab||(!i&&!list.some(x=>x[0]===tab)))show(t,b)});
  panel.replaceChildren(head,img,el('h3','',$('#peer').textContent),el('small','hint',$('#seen').textContent),box,tabs,body);
  panel.hidden=false;$('#app').classList.add('info-open')}
const info=async()=>{const id=K.cid,peer=K.peer,c=K.chat,my=++seq;if(!id)return;
  draw(id,peer,c,{},[],false,true);
  const q=F.query(F.collection(db,'chats',id,'messages'),F.orderBy('at','desc'),F.limit(200));
  for(const [doc,docs] of [[F.getDocFromCache,F.getDocsFromCache],[F.getDoc,F.getDocs]]){
    const safe=x=>x.catch(()=>null),[u,m,pr]=await Promise.all([peer&&safe(doc(F.doc(db,'users',peer))),safe(docs(q)),safe(doc(F.doc(db,'users',K.me.uid,'prefs','chats')))]);
    if(my!==seq||panel.hidden||K.cid!==id)return;
    if(m)draw(id,peer,K.chat,u?.data()||{},m.docs.map(x=>x.data()).filter(x=>!x.hidden?.includes(K.me.uid)),!!pr?.data()?.mute?.includes(id),false)}};
K.manageDone=()=>{if(!panel.hidden)setTimeout(info,300)};
K.manageView=nodes=>{const c=K.chat,ref=F.doc(db,'chats',K.cid),head=el('header','');head.append(btn('back','',info),el('b','','Изменить'));
  const box=el('div','manage');box.append(...nodes.slice(1));
  const extra=[];if(c.admins.includes(K.me.uid)){const pic=photo(c.avatar),a=field('Описание',c.about);
    extra.push(pic,a,btn('check','Сохранить фото и описание',run(async()=>{await F.updateDoc(ref,{about:a.value.trim(),...(pic.value&&{avatar:pic.value})});toast('Сохранено')}),'save'))}
  seq++;panel.replaceChildren(head,...extra,box);panel.hidden=false;$('#app').classList.add('info-open')};
$('#peer').onclick=$('#pava').onclick=null;
hl.addEventListener('click',e=>{if(!e.target.closest('button'))info()});

// поиск прямо в верхней строке
const sb=el('div','sbar'),q=field('Поиск'),day=el('button','day-in'),cnt=el('small',''),res=el('div','sres');day.type='button';day.textContent='📅';day.value='';res.hidden=true;
const cal=el('div','cal');cal.hidden=true;$('#chat').append(cal);let month=new Date();
const nav=(t,f)=>{const b=el('button','',t);b.type='button';b.onclick=f;return b};
function calendar(){
  const y=month.getFullYear(),m=month.getMonth(),has=new Set(all.map(x=>x.m.at?.toDate().toLocaleDateString('sv'))),head=el('header',''),grid=el('div','cal-grid');
  const go=n=>()=>{month=new Date(y,m+n,1);calendar()};
  head.append(nav('‹',go(-1)),el('b','',month.toLocaleDateString('ru',{month:'long',year:'numeric'})),nav('›',go(1)));
  grid.append(...'Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(t=>el('small','',t)),...Array.from({length:(new Date(y,m,1).getDay()+6)%7},()=>el('i','')));
  for(let n=1;n<=new Date(y,m+1,0).getDate();n++){const key=new Date(y,m,n).toLocaleDateString('sv'),b=nav(n,()=>{day.value=key;cal.hidden=true;find()});b.disabled=!has.has(key);if(day.value===key)b.className='on';grid.append(b)}
  cal.replaceChildren(head,grid,nav('Сбросить дату',()=>{day.value='';cal.hidden=true;find()}))}
day.onclick=()=>{cal.hidden=!cal.hidden;res.hidden=true;if(!cal.hidden)calendar()};
let all=[],hits=[],pos=0;
const unsearch=()=>{hd.classList.remove('searching');res.hidden=cal.hidden=true};
const jump=async i=>{const h=hits[i];if(!h)return;pos=i;cnt.textContent=(i+1)+' из '+hits.length;res.hidden=true;
  let li=K.msgById(h.id);if(!li)K.more(all.length-h.n+20);
  for(let t=0;t<30&&!li;t++){await new Promise(r=>setTimeout(r,150));li=K.msgById(h.id)}
  if(!li)return;li.scrollIntoView({block:'center'});li.classList.add('target');setTimeout(()=>li.classList.remove('target'),1500)};
const find=()=>{const t=q.value.trim().toLowerCase();
  hits=t||day.value?all.filter(x=>!x.m.hidden?.includes(K.me.uid)&&(x.m.text||'').toLowerCase().includes(t)&&(!day.value||x.m.at?.toDate().toLocaleDateString('sv')===day.value)).reverse():[];
  cnt.textContent=t||day.value?'Найдено: '+hits.length:'';res.hidden=!hits.length;
  res.replaceChildren(...hits.slice(0,50).map((h,i)=>{const b=el('button','');b.append(el('small','',h.m.at?.toDate().toLocaleDateString('ru')),el('span','',h.m.text||'Вложение'));b.onclick=()=>jump(i);return b}));
  if(!t&&day.value&&hits.length)jump(hits.length-1)};
q.oninput=find;q.onkeydown=e=>{if(e.key==='Enter')jump(pos);if(e.key==='Escape')unsearch()};
const step=(k,n)=>{const b=el('button','',k);b.onclick=()=>jump((pos+n+hits.length)%hits.length);return b};
sb.append(btn('back','',unsearch),q,cnt,day,step('↑',1),step('↓',-1));hd.append(sb);$('#chat').append(res);
$('button[title="Поиск в чате"]').onclick=run(async()=>{const id=K.cid;if(!id)return;hd.classList.add('searching');q.value=day.value=cnt.textContent='';all=[];pos=0;q.focus();
  const ref=F.query(F.collection(db,'chats',id,'messages'),F.orderBy('at'));
  for(const get of [F.getDocsFromCache,F.getDocs]){const s=await get(ref).catch(()=>null);if(K.cid!==id)return;if(s){all=s.docs.map((x,n)=>({id:x.id,n,m:x.data()}));find()}}});
for(const x of [$('#list'),$('#back')])x.addEventListener('click',unsearch);
$('#list').addEventListener('click',shut);$('#back').addEventListener('click',shut);
