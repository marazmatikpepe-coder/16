const K=window.K,{F,db,$,el,toast,run}=K;
const dialog=(...n)=>{const d=$('#dlg'),x=el('button','','Закрыть');x.onclick=()=>d.close();d.replaceChildren(...n,x);if(!d.open)d.showModal();return d};
const btn=(t,f)=>{const b=el('button','',t);b.onclick=run(f);return b};
// приглашения и права (внутри окна информации о группе)
K.extraInfo=(nodes,act,c,ref,admin)=>{
  if(!admin)return;const p=c.perm??{};
  for(const [k,t] of c.type==='group'?[['send','Участники пишут'],['media','Участники шлют файлы и медиа'],['pin','Участники закрепляют']]:[['comments','Комментарии']])
    nodes.push(act(t+': '+(p[k]===false?'нет':'да'),()=>F.updateDoc(ref,{['perm.'+k]:p[k]===false})));
  const link=async approval=>{if(c.invite)await F.deleteDoc(F.doc(db,'invites',c.invite));const code=F.doc(F.collection(db,'invites')).id;
    await F.setDoc(F.doc(db,'invites',code),{chat:ref.id,title:c.title,approval});await F.updateDoc(ref,{invite:code});
    const url=location.origin+location.pathname+'#join='+code;try{await navigator.clipboard.writeText(url);toast('Ссылка скопирована')}catch{prompt('Ссылка',url)}};
  nodes.push(act('Новая ссылка: вход сразу',()=>link(false)),act('Новая ссылка: по заявке',()=>link(true)),
    btn('Заявки на вступление',async()=>{const q=await F.getDocs(F.collection(ref,'requests'));
      dialog(el('b','',q.size?'Заявки':'Заявок нет'),...q.docs.map(d=>{const row=el('div','row'),n=d.data().name;
        row.append(el('span','','@'+n),btn('Принять',async()=>{await F.updateDoc(ref,{members:F.arrayUnion(d.id),['names.'+d.id]:n});await F.deleteDoc(d.ref);row.remove()}),btn('Отклонить',async()=>{await F.deleteDoc(d.ref);row.remove()}));return row}))}))};
// вход по ссылке
const grab=()=>{const m=location.hash.match(/^#join=(\w+)$/);if(m){sessionStorage.join=m[1];history.replaceState(null,'',location.pathname)}};
grab();addEventListener('hashchange',grab);
async function join(code){
  const s=await F.getDoc(F.doc(db,'invites',code));if(!s.exists())return toast('Ссылка не действует');const i=s.data(),me=K.me.uid,ref=F.doc(db,'chats',i.chat);
  dialog(el('b','',i.title),btn(i.approval?'Подать заявку':'Вступить',async()=>{
    try{if(i.approval)await F.setDoc(F.doc(ref,'requests',me),{code,name:K.me.name});else await F.updateDoc(ref,{members:F.arrayUnion(me),['names.'+me]:K.me.name,joinCode:code});
      toast(i.approval?'Заявка отправлена':'Вы вступили')}catch(e){toast('Не получилось: возможно, вы уже участник или заявка уже подана')}
    $('#dlg').close()}))}
setInterval(()=>{const code=sessionStorage.join;if(code&&K.me){delete sessionStorage.join;join(code).catch(e=>toast(e.code))}},700);
// комментарии в каналах
const render=K.render;
K.render=(m,d)=>{const n=render(m,d),c=K.chat;if(c?.type!=='channel'||c.perm?.comments===false)return n;
  const w=el('span','');w.append(n,btn('Комментарии',()=>comments(d.ref)));return w};
function comments(msg){
  const col=F.collection(msg,'comments'),list=el('div','results'),t=el('input',''),names=K.chat.names;t.placeholder='Комментарий';
  const off=F.onSnapshot(F.query(col,F.orderBy('at'),F.limitToLast(200)),q=>list.replaceChildren(...q.docs.map(d=>{const v=d.data({serverTimestamps:'estimate'});return el('p','',v.name+': '+v.text)})),e=>toast(e.code));
  const d=dialog(list,t,btn('Отправить',async()=>{const text=t.value.trim();if(!text)return;t.value='';await F.addDoc(col,{text:text.slice(0,2000),from:K.me.uid,name:'@'+K.me.name,at:F.serverTimestamp()})}));
  d.addEventListener('close',off,{once:true})}
// отправка позже и без звука: долгое нажатие или правый клик по кнопке отправки
const send=$('#go'),later=()=>F.doc(db,'users',K.me.uid,'prefs','later');
function options(){
  const text=$('#text').value.trim();if(!text)return toast('Сначала введите текст');const to=K.cid,other=K.peer,when=el('input','');when.type='datetime-local';
  const done=()=>{$('#text').value='';$('#dlg').close()};
  dialog(btn('Отправить без звука',()=>{K.push({text,silent:true},text,to,other);done()}),when,
    btn('Отправить позже',async()=>{const at=new Date(when.value).getTime();if(!(at>Date.now()))return toast('Выберите время в будущем');
      await F.setDoc(later(),{list:F.arrayUnion({at,to,other,text})},{merge:true});done();toast('Запланировано. Уйдёт, только если K открыт')}))}
let hold,held=false;
send.addEventListener('contextmenu',e=>{e.preventDefault();options()});
send.addEventListener('pointerdown',e=>{held=false;if(e.pointerType!=='mouse')hold=setTimeout(()=>{held=true;options()},500)});
send.addEventListener('pointerup',()=>clearTimeout(hold));send.addEventListener('click',e=>{if(held){e.preventDefault();held=false}});
setInterval(async()=>{if(!K.me||!navigator.onLine)return;try{
  const due=await F.runTransaction(db,async t=>{const all=(await t.get(later())).data()?.list??[],d=all.filter(x=>x.at<=Date.now());if(d.length)t.set(later(),{list:all.filter(x=>x.at>Date.now())});return d});
  for(const x of due)K.push({text:x.text},x.text,x.to,x.other)}catch(e){console.warn(e)}},20000);
// уведомления, пока приложение открыто в фоне (это не push)
let off,owner;const seen=new Map();
setInterval(()=>{const u=K.me?.uid;if(u===owner)return;owner=u;off?.();seen.clear();if(!u)return;
  off=F.onSnapshot(F.query(F.collection(db,'chats'),F.where('members','array-contains',u)),q=>q.docs.forEach(d=>{const v=d.data(),n=v.unread?.[u]??0,old=seen.get(d.id);seen.set(d.id,n);
    if(old===undefined||n<=old||v.lastSilent||!document.hidden||window.Notification?.permission!=='granted'||document.querySelector(`#list li[data-id="${d.id}"].muted`))return;
    const title=v.title??v.names[v.members.find(x=>x!==u)]??'K',o={body:v.last,icon:'icon192.png',tag:d.id};
    navigator.serviceWorker?.getRegistration().then(r=>r?r.showNotification(title,o):new Notification(title,o)).catch(console.warn)}))},700);
addEventListener('click',()=>{if(window.Notification?.permission==='default')Notification.requestPermission()},{once:true});
