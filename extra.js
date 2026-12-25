import {upload} from './media.js';
const K=window.K,{F,db,$,el,toast,run}=K;
const dialog=(...n)=>{const d=$('#dlg'),x=el('button','','Закрыть');x.onclick=()=>d.close();d.replaceChildren(...n,x);if(!d.open)d.showModal();return d};
const input=(type,ph,v)=>{const i=el('input','');i.type=type;i.placeholder=ph||'';if(v!=null)i.value=v;return i};
// отправка картинки: AllWebs, иначе уменьшенная копия в базе
async function host(canvas,max){
  const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.9));
  try{return await upload(new File([blob],'photo.jpg',{type:'image/jpeg'}))}catch(e){console.warn(e)}
  const k=Math.min(1,max/Math.max(canvas.width,canvas.height)),c=el('canvas');c.width=canvas.width*k;c.height=canvas.height*k;c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);
  const u=c.toDataURL('image/jpeg',.7);if(u.length>900000)throw new Error('Не удалось отправить фото');return u}
async function editor(file){
  const img=await createImageBitmap(file),target=K.cid,k=Math.min(1,1600/Math.max(img.width,img.height));
  let turn=0,strokes=[],cur=null;
  const c=el('canvas','editor'),x=c.getContext('2d');
  const range=(name,v,max)=>{const l=el('label','',name),i=input('range','',v);i.min=0;i.max=max;i.oninput=()=>draw();l.append(i);return [l,i]};
  const [l1,br]=range('Яркость',100,200),[l2,co]=range('Контраст',100,200),[l3,sa]=range('Насыщенность',100,200),[l4,wa]=range('Теплота',0,100);
  const color=input('color','','#22c55e'),label=input('text','Текст на фото'),cap=input('text','Подпись'),sq=input('checkbox'),sp=input('checkbox');
  label.oninput=color.oninput=sq.onchange=()=>draw();
  function draw(){
    const w=img.width*k,h=img.height*k,side=turn%2,W=side?h:w,H=side?w:h,S=Math.min(W,H);
    c.width=sq.checked?S:W;c.height=sq.checked?S:H;
    x.save();x.translate(c.width/2,c.height/2);x.rotate(turn*Math.PI/2);x.filter=`brightness(${br.value}%) contrast(${co.value}%) saturate(${sa.value}%) sepia(${wa.value}%)`;x.drawImage(img,-w/2,-h/2,w,h);x.restore();
    x.lineCap=x.lineJoin='round';x.lineWidth=c.width/90;
    for(const s of strokes){x.strokeStyle=s.color;x.beginPath();s.p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke()}
    x.font=`700 ${c.width/14}px system-ui`;x.textAlign='center';x.fillStyle=color.value;x.fillText(label.value,c.width/2,c.height*.92)}
  const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);cur={color:color.value,p:[at(e)]};strokes.push(cur)};
  c.onpointermove=e=>{if(cur){cur.p.push(at(e));draw()}};c.onpointerup=c.onpointercancel=()=>cur=null;
  const btn=(t,f)=>{const b=el('button','',t);b.onclick=f;return b};
  const wrap=(t,i)=>{const l=el('label','',t);l.append(i);return l};
  const send=btn('Отправить',run(async()=>{send.disabled=true;try{const url=await host(c,1280);if(K.cid!==target)return;K.push({type:'image',url,text:cap.value.trim(),spoiler:sp.checked},cap.value.trim()||'Фото');$('#dlg').close()}finally{send.disabled=false}}));
  draw();
  dialog(c,l1,l2,l3,l4,color,label,btn('Повернуть',()=>{turn=(turn+1)%4;strokes=[];draw()}),btn('Отменить штрих',()=>{strokes.pop();draw()}),wrap('Квадрат ',sq),wrap('Под спойлер ',sp),cap,send)}
async function collage(files){
  const target=K.cid,urls=[];toast('Собираю коллаж…');
  for(const f of files){const i=await createImageBitmap(f),k=Math.min(1,1280/Math.max(i.width,i.height)),c=el('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);urls.push(await host(c,480))}
  if(urls.join('').length>900000)throw new Error('Коллаж слишком большой: AllWebs не принял фото');
  if(K.cid===target)K.push({type:'collage',urls},'Коллаж')}
const old=$('#file').onchange;$('#file').multiple=true;
$('#file').onchange=run(async e=>{const all=[...$('#file').files],pics=all.filter(f=>/^image\/(jpeg|png|webp|bmp|avif|heic)/.test(f.type));
  if(!pics.length||pics.length!==all.length){if(all.length>1)toast('Отправится только первый файл');return old(e)}
  $('#file').value='';await (pics.length>1?collage(pics.slice(0,10)):editor(pics[0]))});
// отображение
const render=K.render;
K.render=(m,d)=>{
  if(m.type==='collage'){const g=el('div','collage');for(const u of m.urls){if(!/^(https:|data:image)/.test(u))continue;const i=el('img','');i.src=u;i.onclick=()=>{const b=el('img','full');b.src=u;dialog(b)};g.append(i)}return g}
  if(m.type==='tasks'){const box=el('div','tasks');box.append(el('b','',m.text));
    m.items.forEach((t,i)=>{const who=m.done?.[i],b=el('button','',t+(who?' · '+who:''));b.onclick=run(()=>F.updateDoc(d.ref,{['done.'+i]:who?F.deleteField():K.me.name}));b.className=who?'done':'';box.append(b)});return box}
  const n=render(m);
  if(m.type!=='image'||!(m.text||m.spoiler))return n;
  const w=el('span','');if(m.spoiler){n.classList.add('spoiler');n.onclick=()=>n.classList.add('show')}w.append(n);if(m.text)w.append(K.format(m.text));return w};
// списки задач
const tb={};K.tasks=()=>tb.onclick();
tb.onclick=()=>{const t=input('text','Название'),a=el('textarea','');a.placeholder='Каждая задача с новой строки';const ok=el('button','','Отправить');
  ok.onclick=()=>{const items=a.value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30);if(!items.length)return toast('Добавьте задачу');const title=t.value.trim()||'Задачи';K.push({type:'tasks',text:title,items,done:{}},title);$('#dlg').close()};dialog(t,a,ok)};
// общий поиск
const sb={};K.searchAll=t=>sb.onclick(t);
const KIND={all:()=>true,media:m=>['image','video','collage','round'].includes(m.type),links:m=>/https?:\/\//.test(m.text||''),files:m=>m.type==='file',voice:m=>m.type==='voice'};
sb.onclick=t=>{const q=input('search','Искать во всех чатах',t||''),s=el('div','chips'),res=el('div','results');
  for(const [v,n] of [['all','Всё'],['media','Медиа'],['links','Ссылки'],['files','Файлы'],['voice','Голосовые']]){const o=el('button',v==='all'?'on':'',n);o.onclick=()=>{s.value=v;s.querySelector('.on')?.classList.remove('on');o.classList.add('on');go()};s.append(o)}s.value='all';
  let ver=0;
  const go=run(async()=>{const my=++ver,found=[],chats=await F.getDocs(F.query(F.collection(db,'chats'),F.where('members','array-contains',K.me.uid)));
    await Promise.all(chats.docs.map(async c=>{const v=c.data(),o=v.members.find(i=>i!==K.me.uid)??K.me.uid,name=v.type?v.title:v.names[o];
      const ms=await F.getDocs(F.query(F.collection(c.ref,'messages'),F.orderBy('at','desc'),F.limit(200)));
      for(const d of ms.docs){const m=d.data();if(!m.hidden?.includes(K.me.uid)&&KIND[s.value](m)&&(m.text||'').toLowerCase().includes(q.value.toLowerCase()))found.push({m,name,open:()=>K.open(v.type?null:o,name,v.type?{id:c.id,...v}:null)})}}));
    if(my!==ver)return;
    res.replaceChildren(...found.sort((a,b)=>b.m.at.seconds-a.m.at.seconds).slice(0,50).map(r=>{const b=el('button','',r.name+' · '+r.m.at.toDate().toLocaleDateString('ru')+' — '+(r.m.text||'Вложение').slice(0,60));b.onclick=()=>{$('#dlg').close();r.open()};return b}))});
  let timer;q.oninput=()=>{clearTimeout(timer);timer=setTimeout(go,400)};dialog(q,s,res);go()};
// мини-плеер
let media;const bar=el('div','mini liquid');bar.hidden=true;document.body.append(bar);
const mb=(t,f)=>{const b=el('button','',t);if(t==='⏸'||t==='✕')b.innerHTML=window.icon(t==='✕'?'x':'pause');b.onclick=()=>f(b);bar.append(b);return b};
const play=mb('⏸',()=>media.paused?media.play():media.pause());
const speed=mb('1×',b=>{const v=[.5,1,1.5,2];media.playbackRate=v[(v.indexOf(media.playbackRate)+1)%4];b.textContent=media.playbackRate+'×'});
const vol=input('range','',1);vol.max=1;vol.step=.05;vol.oninput=()=>media.volume=+vol.value;bar.append(vol);
mb('✕',()=>{media.pause();bar.hidden=true});
K.mini=a=>{if(media&&media!==a)media.pause();media=a;a.volume=+vol.value;bar.hidden=false;play.innerHTML=window.icon('pause');speed.textContent=a.playbackRate+'×';
  a.onpause=(f=>()=>{f?.();play.innerHTML=window.icon('play')})(a._pause??=a.onpause);a.addEventListener('playing',()=>play.innerHTML=window.icon('pause'))};
