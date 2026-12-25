const K=window.K,{F,db,$,el,toast,run}=K;
// форматирование: только DOM и textContent, без innerHTML
const RE=/(```[\s\S]+?```|`[^`\n]+`|\*\*.+?\*\*|__.+?__|~~.+?~~|\|\|.+?\|\||_[^_\n]+_|https?:\/\/\S+)/g;
const TAG={'**':'b','__':'u','~~':'s','||':'span'};
K.format=t=>{const out=el('span','txt');String(t??'').split(RE).forEach((p,i)=>{
  if(!(i%2))return out.append(p);
  if(p.startsWith('```'))return out.append(el('pre','',p.slice(3,-3).trim()));
  if(p[0]==='`')return out.append(el('code','',p.slice(1,-1)));
  if(p.startsWith('http')){const a=el('a','',p);a.href=p;a.target='_blank';a.rel='noopener';return out.append(a)}
  const k=p.slice(0,2);
  if(TAG[k]){const n=el(TAG[k],k==='||'?'spoiler':'',p.slice(2,-2));if(k==='||')n.onclick=()=>n.classList.add('show');return out.append(n)}
  out.append(el('i','',p.slice(1,-1)))});return out};
const KEYS={KeyB:'**',KeyL:'_',KeyU:'__',KeyS:'~~',KeyM:'`',KeyP:'||'};
$('#text').addEventListener('keydown',e=>{const w=KEYS[e.code];if(!(e.ctrlKey||e.metaKey)||!w)return;e.preventDefault();const t=e.target;t.setRangeText(w+t.value.slice(t.selectionStart,t.selectionEnd)+w,t.selectionStart,t.selectionEnd,'end')});
// папки
let folder='all';
const bar=el('nav','folders');$('#list').before(bar);
for(const [k,n] of [['all','Все'],['unread','Новые'],['pm','Личные'],['group','Группы'],['channel','Каналы']]){
  const b=el('button',k===folder?'on':'',n);b.onclick=()=>{folder=k;bar.querySelector('.on')?.classList.remove('on');b.classList.add('on');K.filter()};bar.append(b)}
K.filter=()=>[...$('#list').children].forEach(li=>li.hidden=!(folder==='all'||folder===li.dataset.type||(folder==='unread'&&+li.dataset.unread)));
const dialog=(...n)=>{const d=$('#dlg'),x=el('button','','Закрыть');x.onclick=()=>d.close();d.replaceChildren(...n,x);d.showModal();return d};
const input=ph=>{const i=el('input','');i.placeholder=ph;return i};
async function uid(name){const s=await F.getDoc(F.doc(db,'usernames',name.trim().replace('@','').toLowerCase()));if(!s.exists())throw new Error('Не найден: '+name);return s.data().uid}
// создание
const fab=el('button','fab','✏️');fab.title='Создать группу или канал';$('#list').parentNode.append(fab);
fab.onclick=()=>{
  const make=type=>{const title=input('Название'),who=input('Участники: username через запятую'),ok=el('button','','Создать');
    const d=dialog(el('b','',type==='group'?'Новая группа':'Новый канал'),title,who,ok);
    ok.onclick=run(async()=>{const t=title.value.trim().slice(0,60);if(!t)return toast('Введите название');
      const names={[K.me.uid]:K.me.name};for(const n of who.value.split(',').filter(x=>x.trim()))names[await uid(n)]=n.trim().replace('@','').toLowerCase();
      const ref=F.doc(F.collection(db,'chats')),data={type,title:t,owner:K.me.uid,admins:[K.me.uid],members:Object.keys(names),names};
      await F.setDoc(ref,{...data,at:F.serverTimestamp(),last:type==='group'?'Группа создана':'Канал создан'});d.close();K.open(null,t,{id:ref.id,...data})})};
  const g=el('button','','Новая группа'),c=el('button','','Новый канал');g.onclick=()=>make('group');c.onclick=()=>make('channel');dialog(g,c)};
// информация и управление
function info(){
  const c=K.chat,ref=F.doc(db,'chats',K.cid),me=K.me.uid,admin=c.admins.includes(me),owner=c.owner===me,nodes=[el('b','',c.title)];
  const act=(t,f)=>{const b=el('button','',t);b.onclick=run(async()=>{await f();$('#dlg').close()});return b};
  if(admin){const t=input('Название');t.value=c.title;const who=input('Добавить по username');
    nodes.push(t,act('Переименовать',()=>F.updateDoc(ref,{title:t.value.trim().slice(0,60)||c.title})),who,
      act('Добавить',async()=>{const id=await uid(who.value);await F.updateDoc(ref,{members:F.arrayUnion(id),['names.'+id]:who.value.trim().replace('@','').toLowerCase()})}))}
  if(admin||c.type==='group')for(const m of c.members){
    const row=el('div','row');row.append(el('span','','@'+c.names[m]+(m===c.owner?' · владелец':c.admins.includes(m)?' · админ':'')));
    if(owner&&m!==me)row.append(act(c.admins.includes(m)?'Снять':'В админы',()=>F.updateDoc(ref,{admins:c.admins.includes(m)?F.arrayRemove(m):F.arrayUnion(m)})));
    if(admin&&m!==me&&m!==c.owner&&(owner||!c.admins.includes(m)))row.append(act('Удалить',()=>F.updateDoc(ref,{members:F.arrayRemove(m),admins:F.arrayRemove(m)})));
    nodes.push(row)}
  if(!owner)nodes.push(act('Выйти',async()=>{await F.updateDoc(ref,{members:F.arrayRemove(me)});$('#back').click()}));
  dialog(...nodes)}
const profile=$('#peer').onclick;$('#peer').onclick=e=>K.chat?.type?info():profile(e);
// поиск в чате: по тексту и дате среди подгруженных сообщений
const find=el('button','','🔍');find.title='Поиск в чате';$('#calls').before(find);
find.onclick=()=>{if(!K.cid)return;const q=input('Текст'),day=input(''),res=el('div','results');day.type='date';
  const go=run(async()=>{const s=await F.getDocs(F.query(F.collection(db,'chats',K.cid,'messages'),F.orderBy('at','desc'),F.limit(1000)));
    res.replaceChildren(...s.docs.map(d=>d.data()).filter(m=>!m.hidden?.includes(K.me.uid)&&(m.text||'').toLowerCase().includes(q.value.toLowerCase())&&(!day.value||m.at.toDate().toLocaleDateString('sv')===day.value)).slice(0,50).map(m=>el('p','',m.at.toDate().toLocaleString('ru')+' — '+(m.text||'Вложение'))))});
  q.oninput=day.onchange=go;dialog(q,day,res)};
