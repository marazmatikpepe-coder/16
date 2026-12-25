const K=window.K,{F,db,$,el,toast,run}=K;
const list=$('#list'),bar=document.querySelector('.folders');
let P={pin:[],arch:[],mute:[],del:{},folders:[]},owner,off,folder=null,archive=false;
const ref=()=>F.doc(db,'users',K.me.uid,'prefs','chats');
const save=()=>F.setDoc(ref(),P).catch(e=>toast(e.code));
setInterval(()=>{const u=K.me?.uid;if(u===owner)return;owner=u;off?.();P={pin:[],arch:[],mute:[],del:{},folders:[]};folder=null;
  if(u)off=F.onSnapshot(ref(),s=>{P={...P,...s.data()};folders();K.filter()},e=>toast(e.code))},500);
const dialog=(...n)=>{const d=$('#dlg'),x=el('button','','Закрыть');x.onclick=()=>d.close();d.replaceChildren(...n,x);if(!d.open)d.showModal();return d};
const act=(t,f)=>{const b=el('button','',t);b.onclick=run(async()=>{$('#dlg').close();await f()});return b};
const flip=(k,id)=>{P[k]=P[k].includes(id)?P[k].filter(x=>x!==id):[...P[k],id];save()};
// фильтр: базовые папки, свои, архив, поиск по названию
const base=K.filter;
K.filter=()=>{base();const q=$('#q').value.trim().replace('@','').toLowerCase(),own=P.folders.find(f=>f.id===folder);
  for(const li of list.children){const id=li.dataset.id;
    if(own)li.hidden=!own.chats.includes(id);
    if(archive)li.hidden=false;
    if(archive!==P.arch.includes(id))li.hidden=true;
    if(q)li.hidden=!li.querySelector('b').textContent.toLowerCase().includes(q);
    if(P.del[id]>=+li.dataset.at)li.hidden=true;
    li.style.order=P.pin.includes(id)?-1:0;li.classList.toggle('pinned',P.pin.includes(id));li.classList.toggle('muted',P.mute.includes(id))}};
$('#q').addEventListener('input',()=>K.filter());
bar.addEventListener('click',e=>{if(e.target.dataset.own===undefined){folder=null;archive=false;K.filter()}});
function folders(){
  bar.querySelectorAll('[data-own]').forEach(b=>b.remove());
  const add=(text,key,f,color)=>{const b=el('button','',text);b.dataset.own=key;if(color)b.style.borderBottom='3px solid '+color;b.onclick=()=>{bar.querySelector('.on')?.classList.remove('on');b.classList.add('on');f()};bar.append(b);return b};
  for(const f of P.folders){const b=add(f.name,f.id,()=>{folder=f.id;archive=false;base();K.filter()},f.color);
    b.oncontextmenu=e=>{e.preventDefault();dialog(el('b','',f.name),act('Удалить папку',()=>{P.folders=P.folders.filter(x=>x!==f);folder=null;save()}))}}
  add('Архив','arch',()=>{folder=null;archive=true;K.filter()});
  add('+','new',()=>{const n=el('input',''),c=el('input','');n.placeholder='Название папки';c.type='color';c.value='#22c55e';
    dialog(el('b','','Новая папка'),n,c,act('Создать',()=>{if(!n.value.trim())return;P.folders=[...P.folders,{id:'f'+Date.now(),name:n.value.trim().slice(0,20),color:c.value,chats:[]}];save()}))})}
// меню чата
function menu(li){
  const id=li.dataset.id,chat=F.doc(db,'chats',id),t=(k,a,b)=>act(P[k].includes(id)?b:a,()=>flip(k,id));
  dialog(el('b','',li.querySelector('b').textContent),t('pin','Закрепить','Открепить'),t('mute','Выключить уведомления','Включить уведомления'),t('arch','В архив','Из архива'),
    act('Пометить непрочитанным',()=>F.setDoc(chat,{unread:{[K.me.uid]:1}},{merge:true})),
    ...P.folders.map(f=>act((f.chats.includes(id)?'Убрать из «':'Добавить в «')+f.name+'»',()=>{f.chats=f.chats.includes(id)?f.chats.filter(x=>x!==id):[...f.chats,id];save()})),
    act('Убрать из списка',()=>{P.del={...P.del,[id]:Date.now()};save()}))}
let hold,held=false;
list.addEventListener('contextmenu',e=>{const li=e.target.closest('li');if(li){e.preventDefault();menu(li)}});
list.addEventListener('pointerdown',e=>{held=false;const li=e.target.closest('li');if(li&&e.pointerType!=='mouse')hold=setTimeout(()=>{held=true;menu(li)},500)});
for(const n of ['pointerup','pointermove','pointercancel'])list.addEventListener(n,()=>clearTimeout(hold));
list.addEventListener('click',e=>{if(held){e.stopPropagation();e.preventDefault();held=false}},true);
// выбор нескольких сообщений
const sel=new Set(),panel=el('div','selbar liquid'),msgs=$('#msgs');let chatId;panel.hidden=true;msgs.after(panel);
const clear=()=>{sel.clear();panel.hidden=true;msgs.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'))};
const picked=async()=>(await F.getDocs(F.query(F.collection(db,'chats',chatId,'messages'),F.orderBy('at')))).docs.filter(d=>sel.has(d.id));
function pick(li){const id=li.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);li.classList.toggle('sel',sel.has(id));if(!sel.size)return clear();panel.hidden=false;panel.firstChild.textContent='Выбрано: '+sel.size}
const btn=(t,f)=>{const b=el('button','',t);b.onclick=run(f);return b};
panel.append(el('span',''),
  btn('Копировать',async()=>{await navigator.clipboard.writeText((await picked()).map(d=>d.data().text||'Вложение').join('\n'));clear()}),
  btn('Переслать',async()=>{const m=(await picked()).map(d=>d.data());clear();await K.forward(m)}),
  btn('Удалить у меня',async()=>{for(const d of await picked())await F.updateDoc(d.ref,{hidden:F.arrayUnion(K.me.uid)});clear()}),
  btn('✕',clear));
msgs.addEventListener('click',e=>{const li=e.target.closest('li.m');if(sel.size&&li){e.stopPropagation();e.preventDefault();pick(li)}},true);
setInterval(()=>{if(sel.size&&K.cid!==chatId)clear()},300);
const oldMenu=K.menu;K.menu=(d,m,li,mine)=>{if(sel.size)return;oldMenu(d,m,li,mine);$('#menu').lastElementChild.append(btn('Выбрать',()=>{$('#menu').hidden=true;chatId=K.cid;pick(li)}))};
// эмодзи и голосовой ввод
const text=$('#text'),pad=el('div','emoji liquid');pad.hidden=true;$('#send').before(pad);
const stick=$('#stick'),stickers=stick.onclick,sw=el('button','tab','Стикеры');sw.type='button';sw.onclick=e=>{pad.hidden=true;stickers?.call(stick,e)};pad.append(sw);
stick.onclick=()=>pad.hidden=!pad.hidden;text.addEventListener('focus',()=>pad.hidden=true);
const put=s=>text.setRangeText(s,text.selectionStart,text.selectionEnd,'end');
for(const x of '😀😂🤣😊😍😘😎🤔😐🙄😴😭😡🥳🤯😱👍👎👏🙏💪🤝👀❤️🔥✨🎉💯✅❌⚡🌙☀️🐶🐱🍕🍔☕⚽🎮🚗✈️🏠🎵'.match(/\p{Extended_Pictographic}\uFE0F?/gu)){const b=el('button','',x);b.type='button';b.onclick=()=>put(x);pad.append(b)}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
K.dictate=()=>{if(!SR)return toast('Этот браузер не умеет распознавать речь');const r=new SR();r.lang='ru-RU';r.onresult=e=>put(e.results[0][0].transcript+' ');r.onerror=e=>toast('Голосовой ввод: '+e.error);r.start();toast('Говорите…')};
