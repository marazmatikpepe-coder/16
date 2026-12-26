const V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const {initializeApp}=await import(V+'app.js'),A=await import(V+'auth.js'),F=await import(V+'firestore.js');
const app=initializeApp({apiKey:"AIzaSyCLB6XlkVlm2EehMnMxTtrI8iRl8IqonIo",authDomain:"k-messs.firebaseapp.com",projectId:"k-messs",appId:"1:71144575831:web:80014f192ae8c14dcb2412"});
const auth=A.initializeAuth(app,{persistence:A.indexedDBLocalPersistence});
const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);e.className=c;e.textContent=x??'';return e};
const toast=t=>{if(t==='permission-denied')t='Нет доступа: опубликуйте новый firestore.rules в Firebase';$('#toast').textContent=t;setTimeout(()=>$('#toast').textContent='',4000)};
const run=f=>async e=>{e?.preventDefault();try{await f()}catch(x){console.error(x);toast('Ошибка: '+(x.code||x.message))}};
const show=id=>['auth','name','app'].forEach(i=>$('#'+i).hidden=i!==id);
let me,cid,offList,offMsgs,offChat,read=0,docs=[],known=new Set(),peer;
const cache=new Map();
let chat=null;const chats=new Map();
let busy=false,lim=100,pins=[];
const pinBox=el('div','');pinBox.id='pins';$('#msgs').before(pinBox);
const stop=()=>{offList?.();offMsgs?.();offChat?.();cid=null};

async function route(u){
  stop();$('#list').textContent=$('#msgs').textContent='';$('#send').hidden=true;$('#app').classList.remove('open');$('#peer').textContent='Выберите чат';
  me=null;K.listenCalls?.();
  if(!u)return show('auth');
  const s=await F.getDoc(F.doc(db,'users',u.uid));
  if(!s.exists())return show('name');
  me={uid:u.uid,name:s.data().name};$('#me').textContent='@'+me.name;show('app');K.listenCalls();
  offList=F.onSnapshot(F.query(F.collection(db,'chats'),F.where('members','array-contains',me.uid)),{includeMetadataChanges:true},q=>{
    known=new Set(q.docs.map(d=>d.id));chats.clear();q.docs.forEach(d=>chats.set(d.id,d.data()));
    $('#list').replaceChildren(...q.docs.map(d=>({...d.data(),_id:d.id,_wait:d.metadata.hasPendingWrites})).sort((a,b)=>(b.at?.seconds??1e12)-(a.at?.seconds??1e12)).map(c=>{
      const id=c._id,g=c.type?{id,...c}:null,o=c.members.find(x=>x!==me.uid)??me.uid,n=g?c.title:c.names[o];
      const li=el('li','c'+(c._id===cid?' on':'')),av=el('img','av'),t=c.at?.toDate();av.src=c.avatar||ava(n);
      const title=el('b','',n);li.dataset.type=c.type||'pm';li.dataset.id=c._id;li.dataset.at=c.at?.toMillis()??Date.now();li.dataset.unread=c.unread?.[me.uid]||0;
      if(!g)person(o).then(p=>{av.src=p.avatar||ava(p.title||n);title.textContent=p.title||n});
      const side=el('span','side'),time=el('time',''),sm=el('small','');
      if(c.lastFrom===me.uid&&o!==me.uid){time.innerHTML=window.icon(c._wait?'clock':readBy(c)>=(c.at?.toMillis()??Infinity)?'checks':'check')}
      time.append(t?when(t):'');side.append(time);
      const u=c.unread?.[me.uid];if(u)side.append(el('i','unread',u>99?'99+':u));
      if(c.lastImg?.startsWith('https:')){const i=el('img','thumb');i.src=c.lastImg;sm.append(i)}
      sm.append((c.lastFrom===me.uid?'Вы: ':'')+(c.last||''));
      li.append(av,title,side,sm);
      li.onclick=()=>{document.querySelector('li.c.on')?.classList.remove('on');li.classList.add('on');open(o,n,g)};return li}));$('#back').dataset.n=q.docs.reduce((s,d)=>s+(d.id===cid?0:d.data().unread?.[me.uid]||0),0)||'';K.filter?.();
  },e=>toast(e.code));
}
window.K={F,db,$,el,toast,run,push,get me(){return me},get cid(){return cid},msgById:id=>document.querySelector(`#msgs [data-id="${id}"]`),get pins(){return pins},open,get chat(){return cid?chat:null},get peer(){return cid?peer:null}};
const K=window.K;await import('./media.js');await import('./call.js');await import('./stickers.js');await import('./chat.js');await import('./groups.js');await import('./more.js');await import('./extra.js');await import('./links.js');await import('./design.js');await import('./tg.js');await import('./msg.js');K.listenCalls();
A.onAuthStateChanged(auth,u=>busy||route(u).catch(e=>toast(e.code||e.message)));

const ERR={'auth/invalid-credential':'Неверный логин или пароль','auth/email-already-in-use':'Такой аккаунт уже есть','auth/invalid-email':'Проверьте почту или номер','auth/weak-password':'Пароль слишком простой','auth/operation-not-allowed':'Этот способ входа не включён в Firebase','auth/unauthorized-domain':'Добавьте домен сайта в Firebase','permission-denied':'Опубликуйте новые правила Firestore'};
const safe=f=>async e=>{e?.preventDefault();try{await f(e)}catch(x){console.error(x);toast(ERR[x.code]||x.message)}};
// номер без SMS: храним как служебный адрес, владение номером не проверяется
function address(v){
  v=v.trim();if(v.includes('@'))return v;
  let d=v.replace(/\D/g,'');if(d.length===11&&d[0]==='8')d='7'+d.slice(1);
  if(d.length<10||d.length>15)throw new Error('Введите почту или номер с кодом страны');
  return d+'@phone.k-messs.invalid';
}
const avatarData=async f=>{const i=await createImageBitmap(f),s=Math.min(i.width,i.height),c=document.createElement('canvas');c.width=c.height=192;c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,192,192);return (await import('./media.js')).host(c.toDataURL('image/webp',.8))};
$('#fin').onsubmit=safe(async e=>{const f=e.target.elements;await A.signInWithEmailAndPassword(auth,address(f.login.value),f.pw.value)});
$('#fup').onsubmit=safe(async e=>{
  const f=e.target.elements,name=f.user.value.trim().toLowerCase(),btn=e.target.querySelector('.primary');
  if(f.pw.value!==f.pw2.value)return toast('Пароли не совпадают');
  if(!f.first.value.trim())return toast('Введите имя');
  const mail=address(f.login.value),taken=F.doc(db,'usernames',name);
  btn.disabled=busy=true;
  try{
    if((await F.getDoc(taken)).exists())return toast('Username занят');
    const profile={name,title:(f.first.value.trim()+' '+f.last.value.trim()).trim(),about:f.about.value.trim()};
    if(f.ava.files[0])profile.avatar=await avatarData(f.ava.files[0]);
    const {user}=await A.createUserWithEmailAndPassword(auth,mail,f.pw.value);
    await F.runTransaction(db,async t=>{if((await t.get(taken)).exists())throw new Error('Username занят');t.set(taken,{uid:user.uid});t.set(F.doc(db,'users',user.uid),profile)});
    e.target.reset();
  }finally{btn.disabled=busy=false;if(auth.currentUser)await route(auth.currentUser)}
});
$('#gg').onclick=safe(()=>A.signInWithPopup(auth,new A.GoogleAuthProvider(),A.browserPopupRedirectResolver));
$('#gg').hidden=!!window.Capacitor;
$('#rs').onclick=safe(async()=>{const v=$('#fin').elements.login.value.trim();if(!v.includes('@'))return toast('Сброс пароля работает только по почте. Введите её выше');await A.sendPasswordResetEmail(auth,v);toast('Письмо отправлено')});
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{const t=b.dataset.t;b.parentNode.dataset.on=t;$('#fin').hidden=t!=='in';$('#fup').hidden=t!=='up'});
document.querySelectorAll('.out').forEach(b=>b.onclick=run(()=>A.signOut(auth)));
$('#save').onclick=run(async()=>{
  const name=$('#un').value.trim().toLowerCase(),uid=auth.currentUser.uid;
  if(!/^[a-z0-9_]{3,20}$/.test(name))return toast('Неверный формат имени');
  await F.runTransaction(db,async t=>{const r=F.doc(db,'usernames',name);if((await t.get(r)).exists())throw new Error('Имя занято');t.set(r,{uid});t.set(F.doc(db,'users',uid),{name})});
  await route(auth.currentUser);
});
$('#find').onsubmit=run(async()=>{
  const n=$('#q').value.trim().replace('@','').toLowerCase();if(!n)return;
  const s=await F.getDoc(F.doc(db,'usernames',n));if(!s.exists())return toast('Не найдено');
  open(s.data().uid,n);$('#q').value='';
});
const people=new Map();
function person(u){if(!people.has(u))people.set(u,F.getDoc(F.doc(db,'users',u)).then(s=>s.data()||{}).catch(()=>({})));return people.get(u)}
const readBy=c=>Math.max(0,...c.members.filter(x=>x!==me.uid).map(x=>c.read?.[x]?.toMillis()??0));
const when=t=>Date.now()-t<864e5&&t.getDate()===new Date().getDate()?t.toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'}):Date.now()-t<6048e5?t.toLocaleDateString('ru',{weekday:'short'}):t.toLocaleDateString('ru',{day:'2-digit',month:'2-digit',year:'2-digit'});
function markRead(){const l=docs.at(-1)?.data();if(cid&&!document.hidden&&((l&&l.from!==me.uid)||chats.get(cid)?.unread?.[me.uid]))F.setDoc(F.doc(db,'chats',cid),{read:{[me.uid]:F.serverTimestamp()},unread:{[me.uid]:0}},{merge:true}).catch(e=>toast(e.code))}
document.addEventListener('visibilitychange',markRead);
function open(o,n,g){
  $('#pava').src=g?.avatar||ava(n);
  $('#rx').click();
  offMsgs?.();offChat?.();cid=g?g.id:[me.uid,o].sort().join('_');chat=g||null;lim=100;pins=[];drawPins();read=0;docs=[];peer=g?null:o;cache.clear();$('#calls').hidden=!!g||o===me.uid;$('#msgs').textContent='';
  $('#peer').textContent=n;if(!g)person(o).then(p=>{if(peer===o){$('#pava').src=p.avatar||ava(p.title||n);$('#peer').textContent=p.title||n}});$('#send').hidden=false;$('#app').classList.add('open');
  const ref=F.doc(db,'chats',cid),id=cid;
  (g||known.has(id)?Promise.resolve():F.setDoc(ref,{members:[...new Set([me.uid,o])].sort(),names:{[me.uid]:me.name,[o]:n}},{merge:true})).then(()=>{
    if(cid!==id)return;
    offChat=F.onSnapshot(ref,s=>{chat=s.data()??null;if(!chat)return;read=readBy(chat);$('#send').hidden=chat.type==='channel'&&!chat.admins.includes(me.uid);
      if(chat.type){$('#peer').textContent=chat.title;setTimeout(()=>{if(cid===id)$('#seen').textContent=chat.members.length+(chat.type==='channel'?' подписчиков':' участников')},700)}pins=s.data()?.pins??[];drawPins();draw()});
    const listen=()=>offMsgs=F.onSnapshot(F.query(F.collection(ref,'messages'),F.orderBy('at'),F.limitToLast(lim)),{includeMetadataChanges:true},q=>{
      docs=q.docs;draw();
      markRead();
    },e=>toast(e.code));
    listen();window.K.more=n=>{if(n>lim){lim=n;offMsgs();listen()}};
    $('#msgs').onscroll=()=>{if($('#msgs').scrollTop<40&&docs.length>=lim){lim+=100;offMsgs();listen()}};
  }).catch(e=>toast(e.code));
}
function draw(){
  const box=$('#msgs'),bottom=box.scrollHeight-box.scrollTop-box.clientHeight<120,h=box.scrollHeight,top=box.scrollTop,first=box.querySelector('li.m')?.dataset.id;
  const shown=docs.filter(d=>!d.data().hidden?.includes(me.uid)),items=shown.map(d=>{
    const m=d.data({serverTimestamps:'estimate'}),mine=m.from===me.uid,key=d.id+(m.edited?m.text:'')+JSON.stringify(m.re??'')+JSON.stringify(m.done??'')+(chat?.type??'');
    let li=cache.get(key);
    if(!li){li=el('li','m'+(mine?' me':''));li.dataset.id=d.id;if(m.fwd)li.append(el('em','fwd','Переслано от @'+m.fwd));if(chat?.type==='group'&&!mine)li.append(el('b','who','@'+(chat.names[m.from]??'?')));if(m.reply)li.append(el('blockquote','',m.reply.text));li.append(K.render(m,d));if(m.re)li.append(el('div','re',Object.values(m.re).slice(0,3).join(' ')));li.append(el('small',''));cache.set(key,li)}
    const st=!mine?'':window.icon(d.metadata.hasPendingWrites?'clock':m.at.toMillis()<=read?'checks':'check');
    li.lastChild.innerHTML=(m.edited?'изм. ':'')+m.at.toDate().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})+st;
    li.oncontextmenu=e=>{e.preventDefault();K.menu(d,m,li,mine)};li.ondblclick=li.oncontextmenu;
    li.onpointerdown=e=>{if(e.pointerType!=='mouse'){const t=setTimeout(()=>K.menu(d,m,li,mine),450),stop=()=>clearTimeout(t);li.onpointerup=li.onpointercancel=li.onpointermove=stop}};
    return li});
  let day='',n=0;
  for(const d of shown){const t=d.data({serverTimestamps:'estimate'}).at.toDate(),k=t.toDateString();
    if(k!==day){day=k;let c=cache.get(k);if(!c){const now=new Date();c=el('li','day',k===now.toDateString()?'Сегодня':k===new Date(now-864e5).toDateString()?'Вчера':t.toLocaleDateString('ru',{day:'numeric',month:'long'}));cache.set(k,c)}items.splice(n,0,c);n++}n++}
  items.forEach((li,i)=>{if(box.children[i]!==li)box.insertBefore(li,box.children[i]??null)});
  while(box.children.length>items.length)box.lastChild.remove();
  const older=first&&shown[0]?.id!==first;
  if(older&&!bottom)box.scrollTop=top+box.scrollHeight-h;else if(bottom||!first||shown.at(-1)?.data().from===me.uid)box.scrollTop=1e9;
}
function drawPins(){
  pinBox.hidden=!pins.length;pinBox.replaceChildren(...pins.slice(-3).map(p=>{const r=el('div','liquid'),t=el('span','',p.text),x=el('button','','✕');
    t.onclick=()=>{const m=K.msgById(p.id);m?m.scrollIntoView({block:'center',behavior:'smooth'}):toast('Пролистайте выше: сообщение ещё не загружено')};
    x.onclick=run(()=>F.updateDoc(F.doc(db,'chats',cid),{pins:F.arrayRemove(p)}));r.append(t,x);return r}));
}
function push(data,preview,to=cid,other=peer){
  if(!to)return;
  const ref=F.doc(db,'chats',to),b=F.writeBatch(db),others=(chats.get(to)?.members??[other]).filter(x=>x&&x!==me.uid);
  b.set(F.doc(F.collection(ref,'messages')),{...data,from:me.uid,at:F.serverTimestamp()});
  b.set(ref,{last:preview.slice(0,80),lastFrom:me.uid,lastSilent:!!data.silent,lastImg:['image','sticker'].includes(data.type)&&data.url?.startsWith('https:')?data.url:'',at:F.serverTimestamp(),...(others.length&&{unread:Object.fromEntries(others.map(x=>[x,F.increment(1)]))})},{merge:true});
  b.commit().catch(e=>toast(e.code));
}
$('#send').onsubmit=run(()=>{const text=$('#text').value.trim();if(!text)return;$('#text').value='';
  if(K.edit)F.updateDoc(K.edit,{text,edited:F.serverTimestamp()}).catch(e=>toast(e.code));else push(K.reply?{text,reply:K.reply}:{text},text);
  $('#rx').click()});
$('#back').onclick=()=>{offMsgs?.();offChat?.();cid=null;$('#app').classList.remove('open')};
let w=+localStorage.wall||0;
const wide=matchMedia('(orientation:landscape)');
const paint=()=>{const l=localStorage.theme==='light';document.documentElement.classList.toggle('light',l);$('#app').style.backgroundImage=`url(w/${l?'l':'d'}${w%12}${wide.matches?'-h':''}.webp)`};
wide.onchange=paint;
$('#theme').onclick=()=>{localStorage.theme=localStorage.theme==='light'?'dark':'light';paint()};
$('#wall').onclick=()=>{localStorage.wall=++w;paint()};paint();
if('serviceWorker' in navigator&&!window.Capacitor)navigator.serviceWorker.register('sw.js');
