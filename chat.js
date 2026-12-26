const K=window.K,{F,db,$,el,toast,run}=K;
// последний раз в сети
const beat=()=>K.me&&!document.hidden&&F.updateDoc(F.doc(db,'users',K.me.uid),{seen:Date.now()}).catch(()=>{});
setInterval(beat,45000);setTimeout(beat,3000);document.addEventListener('visibilitychange',beat);
let off,watched;
setInterval(()=>{if(K.peer===watched)return;watched=K.peer;off?.();off=null;$('#seen').textContent='';
  if(watched)off=F.onSnapshot(F.doc(db,'users',watched),s=>{const t=s.data()?.seen,a=Date.now()-t;
    $('#seen').textContent=!t||a>2592e5?'был(а) давно':a<9e4?'в сети':'был(а) '+new Date(t).toLocaleString('ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})})},500);
// меню сообщения
K.menu=(d,m,li,mine)=>{
  const box=$('#menu'),r=li.getBoundingClientRect(),list=el('div','liquid'),re=el('div','liquid reacts');
  const close=()=>box.hidden=true,item=(t,f,c)=>{const b=el('button',c||'',t);b.onclick=run(async()=>{close();await f()});list.append(b)};
  for(const x of ['👍','❤️','😂','🔥','😮','😢']){const b=el('button','',x);b.onclick=run(async()=>{close();await F.updateDoc(d.ref,{['re.'+K.me.uid]:m.re?.[K.me.uid]===x?F.deleteField():x})});re.append(b)}
  item('Ответить',()=>{K.reply={mine,text:(m.text||'Вложение').slice(0,80)};$('#rt').textContent=K.reply.text;$('#rbar').hidden=false;$('#text').focus()});
  if(m.text)item('Копировать',()=>navigator.clipboard.writeText(m.text));
  if(mine&&!m.type)item('Изменить',()=>{K.edit=d.ref;$('#rt').textContent='Изменение сообщения';$('#rbar').hidden=false;$('#text').value=m.text;$('#text').focus()});
  const g=K.chat?.type?K.chat:null,admin=!g||g.admins.includes(K.me.uid);
  const label=m.text||'Вложение',chat=F.doc(db,'chats',K.cid),pinned=K.pins.find(p=>p.id===d.id);
  if(g?.type!=='channel'||admin)item(pinned?'Открепить':'Закрепить',()=>F.updateDoc(chat,{pins:pinned?F.arrayRemove(pinned):F.arrayUnion({id:d.id,text:label.slice(0,60)})}));
  item('Переслать',()=>forward(m));
  item('Удалить у меня',()=>F.updateDoc(d.ref,{hidden:F.arrayUnion(K.me.uid)}),'danger');
  if(mine||admin)item('Удалить у всех',async()=>{if(pinned)await F.updateDoc(chat,{pins:F.arrayRemove(pinned)});await F.deleteDoc(d.ref)},'danger');
  box.replaceChildren(re,list);box.hidden=false;
  box.style.setProperty('--x',Math.max(8,Math.min(r.left,innerWidth-270))+'px');box.style.setProperty('--y',Math.max(8,Math.min(r.top,innerHeight-470))+'px');
  box.onclick=e=>e.target===box&&close();
};
$('#rx').onclick=()=>{if(K.edit)$('#text').value='';K.reply=K.edit=null;$('#rbar').hidden=true};
// остров записи
let rec;
const fits=b=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>f.result.length>900000?rej(new Error('Запись слишком большая для отправки без AllWebs')):res(f.result);f.readAsDataURL(b)});
async function record(video){
  if(rec)return;
  const s=await navigator.mediaDevices.getUserMedia({audio:true,video:video&&{width:480,height:480,facingMode:'user'}});
  const r=rec=new MediaRecorder(s,{audioBitsPerSecond:32000,videoBitsPerSecond:1000000}),parts=[],target=K.cid,t0=Date.now(),max=video?60:120;
  const ac=new AudioContext(),an=ac.createAnalyser();ac.createMediaStreamSource(s).connect(an);const buf=new Uint8Array(an.fftSize),wave=$('#rwave');wave.textContent='';
  $('#isle').hidden=false;$('#send').classList.add('rec');$('#preview').hidden=!video;if(video)$('#pv').srcObject=s;
  let send=false;
  const box=video?null:(await import('./media.js')).boxed(s.getAudioTracks()[0]);
  const tick=setInterval(()=>{const sec=(Date.now()-t0)/1000;$('#rtime').textContent=window.clock(sec);$('#preview').style.setProperty('--p',sec/max*100);
    an.getByteTimeDomainData(buf);const i=el('i');i.style.height=4+Math.min(24,Math.max(...buf.map(v=>Math.abs(v-128)))*.6)+'px';wave.append(i);if(wave.children.length>60)wave.firstChild.remove();
    if(sec>=max){send=true;r.stop()}},100);
  r.ondataavailable=e=>parts.push(e.data);
  r.onstop=run(async()=>{const dur=(Date.now()-t0)/1000;clearInterval(tick);ac.close();box?.stop();s.getTracks().forEach(t=>t.stop());rec=null;$('#isle').hidden=$('#preview').hidden=true;$('#send').classList.remove('rec');
    if(!send||K.cid!==target||dur<.7)return;
    const type=r.mimeType.split(';')[0],file=new File(parts,(video?'round.':'voice.')+(type.includes('mp4')?'mp4':'webm'),{type});
    let url;
    try{url=await (await import('./media.js')).upload(box?await box.done:file)}catch(e){console.warn(e)}
    url??=await fits(file);
    if(K.cid===target)K.push({type:video?'round':'voice',url,dur},video?'Видеосообщение':'Голосовое сообщение')});
  $('#rdel').onclick=()=>r.stop();$('#rsend').onclick=()=>{send=true;r.stop()};
  r.start();
}
$('#mic').onclick=run(()=>record(false));$('#cam').onclick=run(()=>record(true));

async function forward(msgs){
  const list=[].concat(msgs),m=list[0];
  const q=await F.getDocs(F.query(F.collection(db,'chats'),F.where('members','array-contains',K.me.uid))),dlg=$('#dlg');
  const names=q.docs.find(c=>c.id===K.cid)?.data().names??{};
  const btns=q.docs.filter(c=>c.data().type!=='channel'||c.data().admins.includes(K.me.uid)).map(c=>{const v=c.data(),o=v.members.find(x=>x!==K.me.uid)??K.me.uid,b=el('button','',v.type?v.title:'@'+v.names[o]);
    b.onclick=()=>{for(const {from,at,re,reply,edited,hidden,fwd,...data} of list)K.push({...data,fwd:fwd??names[from]??''},data.text||'Вложение',c.id,o);dlg.close();toast('Переслано')};return b});
  const x=el('button','','Отмена');x.onclick=()=>dlg.close();dlg.replaceChildren(el('b','','Переслать'),...btns,x);dlg.showModal();
}
K.forward=forward;
