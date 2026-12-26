import {UPLOAD_URL,ALLWEBS_KEY} from './config.js';
const K=window.K,{F,db,$,el,toast,run}=K;
const dataURL=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
async function shrink(file,max){const i=await createImageBitmap(file),k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/webp',.8)}
const fits=d=>{if(d.length>900000)throw new Error('Слишком большой файл');return d};
export async function upload(file){
  if(file.size>250e6)throw new Error('Больше 250 МБ');
  toast('Загрузка…');let err;
  for(const url of [UPLOAD_URL,'https://tiny-brook-b0a2.rimekekea2.workers.dev/'])try{
    const body=new FormData();body.append('source',file);
    const r=await fetch(url,{method:'POST',headers:{'X-API-Key':ALLWEBS_KEY},body}),j=await r.json();
    if(j.image?.url)return j.image.url;err=j.error?.message||'ответ '+r.status}catch(e){err=e.message}
  toast('AllWebs не принял файл: '+err);throw new Error(err);
}
export async function host(data){try{return await upload(new File([await (await fetch(data)).blob()],'avatar.webp',{type:'image/webp'}))}catch(e){return data}}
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
K.render=m=>{
  if(!m.type)return K.format(m.text);
  if(m.type==='pack'){const b=el('button','','Набор: '+m.text);b.onclick=run(()=>K.sticker.openPack(m.pack));return b}
  if(m.type==='sticker'&&m.pack){const w=el('span',''),b=el('button','','⋯');b.onclick=()=>K.sticker.menu(m);w.append(K.sticker.view(m),b);return w}
  if(m.type==='sticker'&&!m.url)return el('span','big',m.text);
  const tag={image:'img',sticker:'img',voice:'audio',video:'video',round:'video',file:'a'}[m.type],n=el(tag,m.type);
  if(!/^(https:|data:)/.test(m.url))return el('span','','Недопустимая ссылка');
  if(m.type==='file'){n.href=m.url;n.download=m.text;n.textContent=m.text;return n}
  if(m.type==='voice')return window.voice(m.url,m.dur);
  if(m.type==='round')return window.round(m.url,m.dur);
  n.src=m.url+(m.from_s||m.to_s?`#t=${m.from_s||0}${m.to_s?','+m.to_s:''}`:'');
  if(tag!=='img'){n.controls=m.type!=='round';if(m.type==='round')n.onclick=()=>n.paused?n.play():n.pause();n.preload='metadata';n.playsInline=true;n.muted=!!m.mute}
  return n;
};
function avatar(p){const i=el('img','ava');i.src=p.avatar?.startsWith('data:')?p.avatar:'icon192.png';return i}
$('#me').onclick=run(async()=>{
  const ref=F.doc(db,'users',K.me.uid),p=(await F.getDoc(ref)).data();
  const t=el('input'),a=el('input'),f=el('input'),ok=el('button','','Сохранить');t.value=p.title||'';t.placeholder='Имя';a.value=p.about||'';a.placeholder='О себе';f.type='file';f.accept='image/*';
  const d=dialog(avatar(p),el('b','','@'+p.name),t,a,f,ok);
  ok.onclick=run(async()=>{await F.updateDoc(ref,{title:t.value.slice(0,50),about:a.value.slice(0,200),...(f.files[0]&&{avatar:await host(await shrink(f.files[0],192))})});d.close()});
});
$('#peer').onclick=run(async()=>{if(!K.peer)return;const p=(await F.getDoc(F.doc(db,'users',K.peer))).data();dialog(avatar(p),el('b','',p.title||p.name),el('span','','@'+p.name),el('p','',p.about))});

// звук внутри видео с чёрным кадром: AllWebs принимает только картинки и видео
export function boxed(track,bps=32000){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),draw=()=>g.fillRect(0,0,64,64);draw();const t=setInterval(draw,200);
  const v=c.captureStream(5).getVideoTracks()[0],type=MediaRecorder.isTypeSupported('video/mp4')?'video/mp4':'video/webm';
  const r=new MediaRecorder(new MediaStream([track,v]),{mimeType:type,audioBitsPerSecond:bps,videoBitsPerSecond:50000}),parts=[];
  r.ondataavailable=e=>parts.push(e.data);
  const done=new Promise(ok=>r.onstop=()=>{clearInterval(t);v.stop();ok(new File(parts,'audio.'+type.slice(6),{type}))});
  r.start();return{done,stop:()=>{if(r.state!=='inactive')r.stop()}};
}
export async function audioToVideo(file){
  const ac=new AudioContext(),buf=await ac.decodeAudioData(await file.arrayBuffer()),src=ac.createBufferSource(),out=ac.createMediaStreamDestination();
  src.buffer=buf;src.connect(out);const b=boxed(out.stream.getAudioTracks()[0],128000);src.onended=b.stop;src.start();
  const f=await b.done;ac.close();return[f,buf.duration];
}
