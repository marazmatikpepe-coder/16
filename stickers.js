import {upload} from './media.js';
const K=window.K,{F,db,el,toast,run,$}=K;
const dataURL=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
const event=(t,n)=>new Promise((r,j)=>{t.addEventListener(n,r,{once:true});t.addEventListener('error',()=>j(new Error('Формат не поддерживается этим браузером')),{once:true})});
export function view(s){
  const n=el(s.kind==='video'?'video':'img','sticker');if(!/^(https:|data:(image|video)\/)/.test(s.url))return el('span','','?');
  if(s.kind==='video')Object.assign(n,{muted:true,loop:true,autoplay:true,playsInline:true});
  n.src=s.url;return n;
}
async function fromVideo(file,start){
  const v=el('video');v.muted=true;v.playsInline=true;const ready=event(v,'loadeddata');v.src=URL.createObjectURL(file);await ready;
  if(start){const s=event(v,'seeked');v.currentTime=start;await s}
  const k=256/Math.max(v.videoWidth,v.videoHeight),c=document.createElement('canvas');c.width=v.videoWidth*k;c.height=v.videoHeight*k;
  const x=c.getContext('2d'),rec=new MediaRecorder(c.captureStream(20),{videoBitsPerSecond:350000}),parts=[];
  rec.ondataavailable=e=>parts.push(e.data);const done=new Promise(r=>rec.onstop=r);
  const tick=()=>{x.clearRect(0,0,c.width,c.height);x.drawImage(v,0,0,c.width,c.height);if(rec.state==='recording')requestAnimationFrame(tick)};
  await v.play();rec.start();tick();setTimeout(()=>{rec.stop();v.pause()},3000);await done;
  URL.revokeObjectURL(v.src);const type=rec.mimeType.split(';')[0];return{kind:'video',file:new File(parts,'sticker.'+(type.includes('mp4')?'mp4':'webm'),{type})};
}
async function make(file,start){
  let s;
  if(file.type.startsWith('video/'))s=await fromVideo(file,start);
  else{
    const head=new TextDecoder('latin1').decode(await file.slice(0,65536).arrayBuffer());
    if(file.type==='image/gif'||head.includes('acTL')||head.includes('ANIM'))s={kind:'img',file}; // анимацию не перекодируем, отправляем оригинал
    else{const i=await createImageBitmap(file),k=256/Math.max(i.width,i.height),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);s={kind:'img',url:c.toDataURL('image/webp',.85)}}
  }
  if(!s.file)return s; // статичная картинка уже уменьшена и хранится в базе
  let url;
  try{url=await upload(s.file)}
  catch(e){url=await dataURL(s.file);if(url.length>700000)throw new Error('AllWebs не принял файл: '+e.message)}
  return{kind:s.kind,url};
}
const btn=(text,f)=>{const b=el('button','',text);b.type='button';b.onclick=run(f);return b};
function show(...nodes){const d=$('#dlg');d.replaceChildren(...nodes,btn('Закрыть',()=>d.close()));if(!d.open)d.showModal()}
const mine=sub=>F.collection(db,'users',K.me.uid,sub);
const save=s=>F.setDoc(F.doc(mine('saved'),s.pack+'_'+s.sid),{url:s.url,kind:s.kind,pack:s.pack,sid:s.sid}).then(()=>toast('В сохранёнках'));
function send(s){if(!K.cid)return toast('Сначала откройте чат');K.push({type:'sticker',url:s.url,kind:s.kind,pack:s.pack,sid:s.sid},'Стикер');$('#dlg').close()}
function grid(list,pick){const g=el('div','grid');list.forEach(s=>{const b=btn('',()=>pick(s));b.append(view(s));g.append(b)});return g}

async function home(){
  const [saved,added]=await Promise.all([F.getDocs(mine('saved')),F.getDocs(mine('packs'))]);
  const name=el('input');name.placeholder='Название нового набора';name.maxLength=40;
  show(el('b','','Сохранёнки'),grid(saved.docs.map(d=>d.data()),send),
    el('b','','Мои наборы'),...added.docs.map(d=>btn(d.data().title,()=>openPack(d.id))),
    btn('Все наборы',catalog),name,btn('Создать набор',async()=>{
      const title=name.value.trim();if(!title)return toast('Введите название');
      const ref=F.doc(F.collection(db,'packs'));await F.setDoc(ref,{title,owner:K.me.uid,at:F.serverTimestamp()});
      await F.setDoc(F.doc(mine('packs'),ref.id),{title});await openPack(ref.id);
    }));
}
async function catalog(){
  const q=await F.getDocs(F.query(F.collection(db,'packs'),F.orderBy('at','desc'),F.limit(100)));
  const find=el('input'),box=el('div','grid one');find.placeholder='Поиск набора';
  const draw=()=>box.replaceChildren(...q.docs.filter(d=>d.data().title.toLowerCase().includes(find.value.toLowerCase())).map(d=>btn(d.data().title,()=>openPack(d.id))));
  find.oninput=draw;draw();show(btn('‹ Назад',home),find,box);
}
export async function openPack(id){
  const ref=F.doc(db,'packs',id),p=(await F.getDoc(ref)).data();if(!p)return toast('Набор не найден');
  const q=await F.getDocs(F.collection(ref,'stickers')),list=q.docs.map(d=>({...d.data(),pack:id,sid:d.id})).sort((a,b)=>a.sid-b.sid);
  const own=p.owner===K.me.uid,nodes=[btn('‹ Назад',home),el('b','',`${p.title} · ${list.length}/96`),grid(list,s=>menu(s,own))];
  nodes.push(btn('Добавить набор себе',()=>F.setDoc(F.doc(mine('packs'),id),{title:p.title}).then(()=>toast('Набор добавлен'))),
    btn('Отправить набор в чат',()=>{if(!K.cid)return toast('Сначала откройте чат');K.push({type:'pack',pack:id,text:p.title},'Набор стикеров');$('#dlg').close()}));
  if(own&&list.length<96){
    const file=el('input'),start=el('input'),label=el('small','','Добавить: картинки, GIF, APNG или видео (берутся 3 секунды)');
    file.type='file';file.multiple=true;file.accept='image/*,video/*';start.type='number';start.placeholder='Видео: с какой секунды';
    file.onchange=run(async()=>{
      const used=new Set(list.map(s=>+s.sid));let n=0;file.disabled=true;
      for(const f of file.files){
        while(used.has(n))n++;if(n>95){toast('В наборе уже 96');break}
        toast('Обработка '+f.name);
        try{await F.setDoc(F.doc(ref,'stickers',String(n)),await make(f,+start.value||0));used.add(n)}catch(e){toast(f.name+': '+e.message)}
      }
      await openPack(id);
    });
    nodes.push(label,start,file);
  }
  show(...nodes);
}
export function menu(s,own){
  const nodes=[view(s),btn('Отправить',()=>send(s)),btn('В сохранёнки',()=>save(s)),btn('Открыть набор',()=>openPack(s.pack))];
  nodes.push(btn('Убрать из сохранёнок',()=>F.deleteDoc(F.doc(mine('saved'),s.pack+'_'+s.sid)).then(home)));
  if(own)nodes.push(btn('Удалить из набора',()=>F.deleteDoc(F.doc(db,'packs',s.pack,'stickers',s.sid)).then(()=>openPack(s.pack))));
  show(...nodes);
}
K.sticker={view,menu,openPack};
$('#stick').onclick=run(home);
