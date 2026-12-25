const V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const {initializeApp}=await import(V+'app.js'),A=await import(V+'auth.js'),F=await import(V+'firestore.js');
const app=initializeApp({apiKey:"AIzaSyCLB6XlkVlm2EehMnMxTtrI8iRl8IqonIo",authDomain:"k-messs.firebaseapp.com",projectId:"k-messs",appId:"1:71144575831:web:80014f192ae8c14dcb2412"});
const auth=A.initializeAuth(app,{persistence:A.indexedDBLocalPersistence});
const db=F.initializeFirestore(app,{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);e.className=c;e.textContent=x??'';return e};
const toast=t=>{$('#toast').textContent=t;setTimeout(()=>$('#toast').textContent='',4000)};
const run=f=>async e=>{e?.preventDefault();try{await f()}catch(x){console.error(x);toast('Ошибка: '+(x.code||x.message))}};
const show=id=>['auth','verify','name','app'].forEach(i=>$('#'+i).hidden=i!==id);
let me,cid,offList,offMsgs,offChat,read=0,docs=[],known=new Set(),peer;
const cache=new Map();
const stop=()=>{offList?.();offMsgs?.();offChat?.();cid=null};

async function route(u){
  stop();$('#list').textContent=$('#msgs').textContent='';$('#send').hidden=true;$('#app').classList.remove('open');$('#peer').textContent='Выберите чат';
  me=null;K.listenCalls?.();
  if(!u)return show('auth');
  if(!u.emailVerified)return show('verify');
  const s=await F.getDoc(F.doc(db,'users',u.uid));
  if(!s.exists())return show('name');
  me={uid:u.uid,name:s.data().name};$('#me').textContent='@'+me.name;show('app');K.listenCalls();
  offList=F.onSnapshot(F.query(F.collection(db,'chats'),F.where('members','array-contains',me.uid)),q=>{
    known=new Set(q.docs.map(d=>d.id));
    $('#list').replaceChildren(...q.docs.map(d=>d.data()).sort((a,b)=>(b.at?.seconds??1e12)-(a.at?.seconds??1e12)).map(c=>{
      const o=c.members.find(x=>x!==me.uid)??me.uid,n=c.names[o];
      const li=el('li','c','@'+n);li.append(el('small','',c.last));li.onclick=()=>open(o,n);return li}));
  },e=>toast(e.code));
}
window.K={F,db,$,el,toast,run,push,get me(){return me},get cid(){return cid},get peer(){return cid?peer:null}};
const K=window.K;await import('./media.js');await import('./call.js');await import('./stickers.js');K.listenCalls();
A.onAuthStateChanged(auth,u=>route(u).catch(e=>toast(e.code||e.message)));

const creds=()=>[auth,$('#em').value.trim(),$('#pw').value];
$('#in').onclick=run(()=>A.signInWithEmailAndPassword(...creds()));
$('#up').onclick=run(async()=>{const c=await A.createUserWithEmailAndPassword(...creds());await A.sendEmailVerification(c.user)});
$('#gg').onclick=run(()=>A.signInWithPopup(auth,new A.GoogleAuthProvider(),A.browserPopupRedirectResolver));
$('#gg').hidden=!!window.Capacitor;
$('#rs').onclick=run(async()=>{await A.sendPasswordResetEmail(auth,$('#em').value.trim());toast('Письмо отправлено')});
$('#again').onclick=run(async()=>{await A.sendEmailVerification(auth.currentUser);toast('Отправлено')});
$('#chk').onclick=run(async()=>{const u=auth.currentUser;await u.reload();if(!u.emailVerified)return toast('Почта ещё не подтверждена');await u.getIdToken(true);await route(u)});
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
function open(o,n){
  offMsgs?.();offChat?.();cid=[me.uid,o].sort().join('_');read=0;docs=[];peer=o;cache.clear();$('#calls').hidden=o===me.uid;$('#msgs').textContent='';
  $('#peer').textContent='@'+n;$('#send').hidden=false;$('#app').classList.add('open');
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
    const m=d.data({serverTimestamps:'estimate'}),mine=m.from===me.uid,key=d.id+(m.edited?.seconds??'')+(m.edited?m.text:'');
    let li=cache.get(key);
    if(!li){li=el('li','m'+(mine?' me':''));li.append(K.render(m),el('small',''));cache.set(key,li)}
    const st=!mine?'':d.metadata.hasPendingWrites?' 🕓':m.at.toMillis()<=read?' ✓✓':' ✓';
    li.lastChild.textContent=(m.edited?'изм. ':'')+m.at.toDate().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})+st;
    li.ondblclick=!mine?null:()=>{
      if(!m.type){const t=prompt('Изменить сообщение (пусто — удалить)',m.text);if(t===null)return;
        if(t.trim())return F.updateDoc(d.ref,{text:t.trim().slice(0,4000),edited:F.serverTimestamp()}).catch(e=>toast(e.code))}
      if(confirm('Удалить сообщение?'))F.deleteDoc(d.ref)};
    return li});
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
$('#send').onsubmit=run(()=>{const text=$('#text').value.trim();if(!text)return;$('#text').value='';push({text},text)});
$('#back').onclick=()=>{offMsgs?.();offChat?.();cid=null;$('#app').classList.remove('open')};
let w=+localStorage.wall||0;
const paint=()=>{const l=localStorage.theme==='light';document.documentElement.classList.toggle('light',l);$('#chat').style.backgroundImage=`url(w/${l?'l':'d'}${w%12}.webp)`};
$('#theme').onclick=()=>{localStorage.theme=localStorage.theme==='light'?'dark':'light';paint()};
$('#wall').onclick=()=>{localStorage.wall=++w;paint()};paint();
if('serviceWorker' in navigator&&!window.Capacitor)navigator.serviceWorker.register('sw.js');
