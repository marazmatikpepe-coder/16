// меню сообщения и режим выбора, как в Telegram
const K=window.K,{F,db,$,el,toast,run}=K,I=window.icon,msgs=$('#msgs'),d=$('#dlg');
const cm=el('div','');cm.id='cm';cm.hidden=true;document.body.append(cm);
const btn=(icon,text,f,c='')=>{const b=el('button',c);b.type='button';b.innerHTML=icon?I(icon):'';if(text)b.append(el('span','',text));b.onclick=f;return b};
let at={x:0,y:0},opened=0,cid;const sel=new Set();
for(const n of ['pointerdown','contextmenu'])addEventListener(n,e=>{if(!cm.contains(e.target))at={x:e.clientX,y:e.clientY}},true);
const close=()=>{cm.hidden=true;msgs.querySelector('.target')?.classList.remove('target')};
const isAdmin=()=>K.chat?.type&&K.chat.admins.includes(K.me.uid);
const chatRef=()=>F.doc(db,'chats',K.cid);

// удаление с галочкой «у всех»
function remove(list,done){
  const all=isAdmin()||list.every(x=>x.data().from===K.me.uid),id=K.cid,pins=[...K.pins],check=el('input',''),label=el('label','check');
  check.type='checkbox';label.append(check,'Также удалить у всех');
  const no=btn('','Отмена',()=>d.close()),yes=btn('','Удалить',run(async()=>{d.close();done?.();
    for(const x of list){
      if(!check.checked){await F.updateDoc(x.ref,{hidden:F.arrayUnion(K.me.uid)});continue}
      const pin=pins.find(p=>p.id===x.id);if(pin)await F.updateDoc(F.doc(db,'chats',id),{pins:F.arrayRemove(pin)});
      await F.deleteDoc(x.ref)}
    if(check.checked)await recount(id,list.map(x=>x.data()))}),'danger');
  d.replaceChildren(el('b','',list.length>1?`Удалить сообщения (${list.length})?`:'Удалить сообщение?'),...(all?[label]:[]),yes,no);d.showModal()}

K.menu=(doc,m,li,mine)=>{
  if(sel.size){if(sel.size===1&&sel.has(li.dataset.id))stop();else return many(li)}
  close();opened=Date.now();li.classList.add('target');
  const bar=el('div','cm-re'),list=el('div','cm-list');
  const react=x=>btn('','',run(async()=>{close();await F.updateDoc(doc.ref,{['re.'+K.me.uid]:m.re?.[K.me.uid]===x?F.deleteField():x})}),m.re?.[K.me.uid]===x?'mine':'');
  const emoji=x=>{const b=react(x);b.textContent=x;return b};
  bar.append(...['👍','❤️','😂','🔥','😮','😢','🙏'].map(emoji));
  const more=btn('','',()=>{bar.classList.add('all');more.remove();bar.append(...['👎','🎉','🤔','😡','🥰','👏','💯','🤝','👀','😁','🤯','💔','🤣','😎'].map(emoji))});more.textContent='⌄';bar.append(more);
  const item=(icon,text,f,c)=>list.append(btn(icon,text,run(async()=>{close();await f()}),c));
  const can=!K.chat?.type||K.chat.type!=='channel'||isAdmin(),pinned=K.pins.find(p=>p.id===doc.id);
  if(can)item('reply','Ответить',()=>{K.reply={mine,text:(m.text||'Вложение').slice(0,80)};$('#rt').textContent=K.reply.text;$('#rbar').hidden=false;$('#text').focus()});
  if(mine&&!m.type)item('edit','Изменить',()=>{K.edit=doc.ref;$('#rt').textContent='Изменение сообщения';$('#rbar').hidden=false;$('#text').value=m.text;$('#text').focus()});
  if(m.text)item('copy','Копировать текст',async()=>{await navigator.clipboard.writeText(m.text);toast('Текст скопирован')});
  if(can)item('pin',pinned?'Открепить':'Закрепить',()=>F.updateDoc(chatRef(),{pins:pinned?F.arrayRemove(pinned):F.arrayUnion({id:doc.id,text:(m.text||'Вложение').slice(0,60)})}));
  item('fwd','Переслать',()=>K.forward(m));
  item('check','Выбрать',()=>{cid=K.cid;toggle(li)});
  item('trash','Удалить',()=>remove([doc]),'danger');
  cm.replaceChildren(bar,list);cm.hidden=false;
  const box=cm.firstChild,w=Math.max(box.offsetWidth,list.offsetWidth),h=box.offsetHeight+list.offsetHeight+8;
  box.parentNode.style.setProperty('--x',Math.max(8,Math.min(at.x,innerWidth-w-8))+'px');
  cm.style.setProperty('--y',Math.max(8,Math.min(at.y-60,innerHeight-h-8))+'px')};
function many(li){
  close();sel.add(li.dataset.id);paint();opened=Date.now();
  const list=el('div','cm-list'),names=['Отменить выбор','Переслать','Копировать','Удалить'];
  top.querySelectorAll('button').forEach((b,i)=>list.append(btn(['x','fwd','copy','trash'][i],names[i],()=>{close();b.click()},i===3?'danger':'')));
  cm.replaceChildren(list);cm.hidden=false;
  cm.style.setProperty('--x',Math.max(8,Math.min(at.x,innerWidth-list.offsetWidth-8))+'px');
  cm.style.setProperty('--y',Math.max(8,Math.min(at.y,innerHeight-list.offsetHeight-8))-54+'px')}
// после удаления у всех пересчитываем непрочитанные и превью
async function recount(id,gone){
  const ref=F.doc(db,'chats',id),c=(await F.getDoc(ref)).data(),upd={};
  for(const u of c.members){const n=c.unread?.[u]||0;if(!n)continue;
    const k=gone.filter(x=>x.from!==u&&(!c.read?.[u]||!x.at||x.at.toMillis()>c.read[u].toMillis())).length;if(k)upd['unread.'+u]=Math.max(0,n-k)}
  const l=(await F.getDocs(F.query(F.collection(db,'chats',id,'messages'),F.orderBy('at','desc'),F.limit(1)))).docs[0]?.data();
  upd.last=l?(l.text||{image:'🖼 Фото',voice:'Голосовое сообщение',round:'Видеосообщение'}[l.type]||'Вложение').slice(0,80):'';
  upd.lastFrom=l?.from||'';upd.lastImg=l&&['image','sticker'].includes(l.type)&&l.url?.startsWith('https:')?l.url:'';
  await F.updateDoc(ref,upd)}
cm.onclick=e=>{if(e.target===cm&&Date.now()-opened>400)close()};
cm.oncontextmenu=e=>{e.preventDefault();if(e.target===cm)close()};

// режим выбора
const top=el('div','selbar2');top.hidden=true;$('#chat').append(top);
const count=el('b','');
const picked=async()=>(await F.getDocs(F.query(F.collection(db,'chats',cid,'messages'),F.orderBy('at')))).docs.filter(x=>sel.has(x.id));
const stop=()=>{sel.clear();paint()};
function paint(){for(const li of msgs.querySelectorAll('li.m'))li.classList.toggle('sel',sel.has(li.dataset.id));
  msgs.classList.toggle('selecting',!!sel.size);top.hidden=!sel.size;count.textContent='Выбрано: '+sel.size}
function toggle(li){const id=li.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);paint()}
top.append(btn('x','',stop),count,
  btn('fwd','Переслать',run(async()=>{const m=(await picked()).map(x=>x.data());stop();await K.forward(m)})),
  btn('copy','Копировать',run(async()=>{await navigator.clipboard.writeText((await picked()).map(x=>x.data().text||'Вложение').join('\n'));stop();toast('Скопировано')})),
  btn('trash','Удалить',run(async()=>remove(await picked(),stop)),'danger'));
msgs.addEventListener('click',e=>{if(!sel.size)return;e.stopPropagation();e.preventDefault();const li=e.target.closest('li.m');if(li)toggle(li)},true);
new MutationObserver(()=>{if(sel.size)paint()}).observe(msgs,{childList:true});
addEventListener('keydown',e=>{if(e.key==='Escape'){close();if(sel.size)stop()}});
setInterval(()=>{if((sel.size&&K.cid!==cid)){stop()}},300);
