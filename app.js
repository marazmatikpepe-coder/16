const V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const {initializeApp}=await import(V+'app.js'),A=await import(V+'auth.js'),F=await import(V+'firestore.js');
const app=initializeApp({apiKey:"AIzaSyCLB6XlkVlm2EehMnMxTtrI8iRl8IqonIo",authDomain:"k-messs.firebaseapp.com",projectId:"k-messs",appId:"1:71144575831:web:80014f192ae8c14dcb2412"});
const auth=A.initializeAuth(app,{persistence:A.indexedDBLocalPersistence});
const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);e.className=c;e.textContent=x??'';return e};
const toast=t=>{$('#toast').textContent=t;setTimeout(()=>$('#toast').textContent='',4000)};
const run=f=>async e=>{e?.preventDefault();try{await f()}catch(x){console.error(x);toast('Ошибка: '+(x.code||x.message))}};
const show=id=>['auth','name','app'].forEach(i=>$('#'+i).hidden=i!==id);
let me,cid,offList,offMsgs,offChat,read=0,docs=[],known=new Set(),peer;
const cache=new Map();
let busy=false;
const stop=()=>{offList?.();offMsgs?.();offChat?.();cid=null};

async function route(u){
  stop();$('#list').textContent=$('#msgs').textContent='';$('#send').hidden=true;$('#app').classList.remove('open');$('#peer').textContent='Выберите чат';
  me=null;K.listenCalls?.();
  if(!u)return show('auth');
  const s=await F.getDoc(F.doc(db,'users',u.uid));
  if(!s.exists())return show('name');
  me={uid:u.uid,name:s.data().name};$('#me').textContent='@'+me.name;show('app');K.listenCalls();
  offList=F.onSnapshot(F.query(F.collection(db,'chats'),F.where('members','array-contains',me.uid)),q=>{
    known=new Set(q.docs.map(d=>d.id));
    $('#list').replaceChildren(...q.docs.map(d=>d.data()).sort((a,b)=>(b.at?.seconds??1e12)-(a.at?.seconds??1e12)).map(c=>{
      const o=c.members.find(x=>x!==me.uid)??me.uid,n=c.names[o];
      const li=el('li','c'+(c.members.join('_')===cid?' on':'')),av=el('img','av'),t=c.at?.toDate();av.src='icon192.png';
      const title=el('b','',n);person(o).then(p=>{av.src=p.avatar||'icon192.png';title.textContent=p.title||n});
      li.append(av,title,el('time','',t?t.toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'}):''),el('small','',(c.last||'').replace(/^[^\p{L}\p{N}]+/u,'')));
      li.onclick=()=>{document.querySelector('li.c.on')?.classList.remove('on');li.classList.add('on');open(o,n)};return li}));
  },e=>toast(e.code));
}
window.K={F,db,$,el,toast,run,push,get me(){return me},get cid(){return cid},get peer(){return cid?peer:null}};
const K=window.K;await import('./media.js');await import('./call.js');await import('./stickers.js');await import('./chat.js');K.listenCalls();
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
const avatarData=async f=>{const i=await createImageBitmap(f),s=Math.min(i.width,i.height),c=document.createElement('canvas');c.width=c.height=192;c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,192,192);return c.toDataURL('image/webp',.8)};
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
function open(o,n){
  $('#pava').src='icon192.png';
  $('#rx').click();
  offMsgs?.();offChat?.();cid=[me.uid,o].sort().join('_');read=0;docs=[];peer=o;cache.clear();$('#calls').hidden=o===me.uid;$('#msgs').textContent='';
  $('#peer').textContent=n;person(o).then(p=>{if(peer===o){$('#pava').src=p.avatar||'icon192.png';$('#peer').textContent=p.title||n}});$('#send').hidden=false;$('#app').classList.add('open');
  const ref=F.doc(db,'chats',cid),id=cid;
  (known.has(id)?Promise.resolve():F.setDoc(ref,{members:[...new Set([me.uid,o])].sort(),names:{[me.uid]:me.name,[o]:n}},{merge:true})).then(()=>{
    if(cid!==id)return;
    offChat=F.onSnapshot(ref,s=>{read=s.data()?.read?.[o]?.toMillis()??0;draw()});
    offMsgs=F.onSnapshot(F.query(F.collection(ref,'messages'),F.orderBy('at'),F.limitToLast(100)),{includeMetadataChanges:true},q=>{
      docs=q.docs;draw();
      if(docs.at(-1)?.data().from===o&&!document.hidden)F.setDoc(ref,{read:{[me.uid]:F.serverTimestamp()}},{merge:true});
    },e=>toast(e.code));
  }).catch(e=>toast(e.code));
}
function draw(){
  const box=$('#msgs'),items=docs.map(d=>{
    const m=d.data({serverTimestamps:'estimate'}),mine=m.from===me.uid,key=d.id+(m.edited?m.text:'')+JSON.stringify(m.re??'');
    let li=cache.get(key);
    if(!li){li=el('li','m'+(mine?' me':''));if(m.reply)li.append(el('blockquote','',m.reply.text));li.append(K.render(m));if(m.re)li.append(el('div','re',Object.values(m.re).slice(0,3).join(' ')));li.append(el('small',''));cache.set(key,li)}
    const st=!mine?'':window.icon(d.metadata.hasPendingWrites?'clock':m.at.toMillis()<=read?'checks':'check');
    li.lastChild.innerHTML=(m.edited?'изм. ':'')+m.at.toDate().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})+st;
    li.oncontextmenu=e=>{e.preventDefault();K.menu(d,m,li,mine)};li.ondblclick=li.oncontextmenu;
    li.onpointerdown=e=>{if(e.pointerType!=='mouse'){const t=setTimeout(()=>K.menu(d,m,li,mine),450),stop=()=>clearTimeout(t);li.onpointerup=li.onpointercancel=li.onpointermove=stop}};
    return li});
  let day='',n=0;
  for(const d of docs){const t=d.data({serverTimestamps:'estimate'}).at.toDate(),k=t.toDateString();
    if(k!==day){day=k;let c=cache.get(k);if(!c){const now=new Date();c=el('li','day',k===now.toDateString()?'Сегодня':k===new Date(now-864e5).toDateString()?'Вчера':t.toLocaleDateString('ru',{day:'numeric',month:'long'}));cache.set(k,c)}items.splice(n,0,c);n++}n++}
  items.forEach((li,i)=>{if(box.children[i]!==li)box.insertBefore(li,box.children[i]??null)});
  while(box.children.length>items.length)box.lastChild.remove();
  box.scrollTop=1e9;
}
function push(data,preview){
  if(!cid)return;
  const ref=F.doc(db,'chats',cid),b=F.writeBatch(db);
  b.set(F.doc(F.collection(ref,'messages')),{...data,from:me.uid,at:F.serverTimestamp()});
  b.set(ref,{last:preview.slice(0,80),at:F.serverTimestamp()},{merge:true});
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
