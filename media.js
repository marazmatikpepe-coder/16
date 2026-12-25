import {UPLOAD_URL,ALLWEBS_KEY} from './config.js';
const K=window.K,{F,db,$,el,toast,run}=K;
const dataURL=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
async function shrink(file,max){const i=await createImageBitmap(file),k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/webp',.8)}
const fits=d=>{if(d.length>900000)throw new Error('Слишком большой файл');return d};
export async function upload(file){
  if(file.size>250e6)throw new Error('Больше 250 МБ');
  const body=new FormData();body.append('source',file);
  toast('Загрузка…');
  const r=await fetch(UPLOAD_URL,{method:'POST',headers:{'X-API-Key':ALLWEBS_KEY},body}),j=await r.json();
  if(!j.image?.url)throw new Error(j.error?.message||'Сервер не принял файл');
  return j.image.url;
}
$('#file').onchange=run(async()=>{
  const f=$('#file').files[0];$('#file').value='';if(!f)return;
  if(f.type.startsWith('video/'))return trim(f);
  if(f.type.startsWith('image/')){
    let url;try{url=await upload(f)}catch(e){console.warn(e);url=fits(await shrink(f,1280))}
    return K.push({type:'image',url},'🖼 Фото');
  }
  K.push({type:'file',url:fits(await dataURL(f)),text:f.name},'📎 '+f.name);
});
function dialog(...nodes){const d=$('#dlg'),x=el('button','','Закрыть');x.onclick=()=>d.close();d.replaceChildren(...nodes,x);d.showModal();return d}
function trim(f){
  const v=el('video'),a=el('input'),b=el('input'),m=el('input'),ml=el('label','','Без звука '),go=el('button','','Отправить');
  v.src=URL.createObjectURL(f);v.controls=true;v.playsInline=true;a.type=b.type='number';a.placeholder='Начало, сек';b.placeholder='Конец, сек';m.type='checkbox';ml.append(m);
  const d=dialog(v,a,b,ml,go);
  go.onclick=run(async()=>{go.disabled=true;try{const url=await upload(f);K.push({type:'video',url,from_s:+a.value||0,to_s:+b.value||0,mute:m.checked},'🎬 Видео');d.close()}finally{go.disabled=false}});
}
let rec;
async function record(video,btn){
  if(rec)return rec.stop();
  const s=await navigator.mediaDevices.getUserMedia({audio:true,video:video&&{width:480,height:480,facingMode:'user'}});
  const parts=[],target=K.cid;rec=new MediaRecorder(s,{audioBitsPerSecond:24000,videoBitsPerSecond:1000000});
  rec.ondataavailable=e=>parts.push(e.data);
  rec.onstop=run(async()=>{clearTimeout(timer);s.getTracks().forEach(t=>t.stop());btn.classList.remove('on');const type=rec.mimeType;rec=null;
    if(K.cid!==target)return toast('Запись отменена');
    if(!video)return K.push({type:'voice',url:fits(await dataURL(new Blob(parts,{type})))},'🎤 Голосовое');
    const mime=type.split(';')[0],file=new File(parts,'round.'+(mime.includes('mp4')?'mp4':'webm'),{type:mime});
    let url;
    try{url=await upload(file)}
    catch(e){url=await dataURL(file);if(url.length>900000)throw new Error('AllWebs не принял кружок: '+e.message)}
    if(K.cid!==target)return toast('Чат сменился, кружок не отправлен');
    K.push({type:'round',url},'⭕ Видеосообщение')});
  const timer=setTimeout(()=>rec?.stop(),video?60000:120000);
  rec.start();btn.classList.add('on');toast('Идёт запись. Нажмите ещё раз, чтобы отправить');
}
$('#mic').onclick=run(()=>record(false,$('#mic')));
$('#cam').onclick=run(()=>record(true,$('#cam')));
K.render=m=>{
  if(!m.type)return el('span','',m.text);
  if(m.type==='pack'){const b=el('button','','🗂 Набор: '+m.text);b.onclick=run(()=>K.sticker.openPack(m.pack));return b}
  if(m.type==='sticker'&&m.pack){const w=el('span',''),b=el('button','','⋯');b.onclick=()=>K.sticker.menu(m);w.append(K.sticker.view(m),b);return w}
  if(m.type==='sticker'&&!m.url)return el('span','big',m.text);
  const tag={image:'img',sticker:'img',voice:'audio',video:'video',round:'video',file:'a'}[m.type],n=el(tag,m.type);
  if(!/^(https:|data:)/.test(m.url))return el('span','','Недопустимая ссылка');
  if(m.type==='file'){n.href=m.url;n.download=m.text;n.textContent='📎 '+m.text;return n}
  if(m.type==='voice')return window.voice(m.url);
  n.src=m.url+(m.from_s||m.to_s?`#t=${m.from_s||0}${m.to_s?','+m.to_s:''}`:'');
  if(tag!=='img'){n.controls=m.type!=='round';if(m.type==='round')n.onclick=()=>n.paused?n.play():n.pause();n.preload='metadata';n.playsInline=true;n.muted=!!m.mute}
  return n;
};
function avatar(p){const i=el('img','ava');i.src=p.avatar?.startsWith('data:')?p.avatar:'icon192.png';return i}
$('#me').onclick=run(async()=>{
  const ref=F.doc(db,'users',K.me.uid),p=(await F.getDoc(ref)).data();
  const t=el('input'),a=el('input'),f=el('input'),ok=el('button','','Сохранить');t.value=p.title||'';t.placeholder='Имя';a.value=p.about||'';a.placeholder='О себе';f.type='file';f.accept='image/*';
  const d=dialog(avatar(p),el('b','','@'+p.name),t,a,f,ok);
  ok.onclick=run(async()=>{await F.updateDoc(ref,{title:t.value.slice(0,50),about:a.value.slice(0,200),...(f.files[0]&&{avatar:await shrink(f.files[0],192)})});d.close()});
});
$('#peer').onclick=run(async()=>{if(!K.peer)return;const p=(await F.getDoc(F.doc(db,'users',K.peer))).data();dialog(avatar(p),el('b','',p.title||p.name),el('span','','@'+p.name),el('p','',p.about))});
