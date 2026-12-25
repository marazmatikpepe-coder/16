import {METERED_KEY} from './config.js';
const K=window.K,{F,db,$,el,toast,run}=K;
let pc,ref,stream,subs=[],incoming;
async function ice(){
  const stun=[{urls:'stun:stun.l.google.com:19302'}];
  if(!METERED_KEY)return stun;
  try{const r=await fetch('https://k-messenger.metered.live/api/v1/turn/credentials?apiKey='+METERED_KEY);return r.ok?await r.json():stun}catch{return stun}
}
function end(tell=true){
  if(tell&&ref)F.updateDoc(ref,{state:'end'}).catch(console.warn);
  subs.forEach(u=>u());subs=[];pc?.close();stream?.getTracks().forEach(t=>t.stop());pc=ref=stream=incoming=null;$('#call').hidden=true;
}
async function prepare(video,label){
  $('#call').hidden=false;$('#who').textContent=label;$('#accept').hidden=true;
  stream=await navigator.mediaDevices.getUserMedia({audio:true,video});
  pc=new RTCPeerConnection({iceServers:await ice()});
  stream.getTracks().forEach(t=>pc.addTrack(t,stream));$('#local').srcObject=stream;
  pc.ontrack=e=>$('#remote').srcObject=e.streams[0];
  pc.onconnectionstatechange=()=>{$('#who').textContent=label+' · '+pc.connectionState;if(pc.connectionState==='failed')toast('Нет соединения: нужен ключ TURN')};
}
const send=side=>e=>e.candidate&&F.addDoc(F.collection(ref,side),e.candidate.toJSON()).catch(console.warn);
const recv=side=>F.onSnapshot(F.collection(ref,side),q=>q.docChanges().forEach(c=>c.type==='added'&&pc.addIceCandidate(c.doc.data()).catch(console.warn)));
const watch=()=>F.onSnapshot(ref,s=>{const d=s.data();if(d?.state==='end')return end(false);if(d?.answer&&d.from===K.me.uid&&!pc.currentRemoteDescription)pc.setRemoteDescription(d.answer).then(()=>subs.push(recv('b')))});
async function start(video){
  if(pc||!K.peer)return;
  try{
    const to=K.peer;await prepare(video,'Звоним…');
    ref=F.doc(F.collection(db,'calls'));const offer=await pc.createOffer();
    await F.setDoc(ref,{from:K.me.uid,to,name:K.me.name,video,state:'ring',at:Date.now(),offer:{type:offer.type,sdp:offer.sdp}});
    pc.onicecandidate=send('a');await pc.setLocalDescription(offer);subs.push(watch());
  }catch(e){end();throw e}
}
$('#vcall').onclick=run(()=>start(true));$('#acall').onclick=run(()=>start(false));$('#hang').onclick=()=>end();
$('#accept').onclick=run(async()=>{
  const d=incoming;
  try{
    await prepare(d.video,'@'+d.name);pc.onicecandidate=send('b');
    await pc.setRemoteDescription(d.offer);const a=await pc.createAnswer();await pc.setLocalDescription(a);
    await F.updateDoc(ref,{state:'on',answer:{type:a.type,sdp:a.sdp}});subs.push(recv('a'));
  }catch(e){end();throw e}
});
let off;
K.listenCalls=()=>{off?.();off=K.me&&F.onSnapshot(F.query(F.collection(db,'calls'),F.where('to','==',K.me.uid),F.where('state','==','ring')),q=>q.docChanges().forEach(c=>{
  const d=c.doc.data();if(c.type!=='added'||ref||Date.now()-d.at>60000)return;
  ref=c.doc.ref;incoming=d;$('#call').hidden=false;$('#accept').hidden=false;$('#who').textContent=(d.video?'Видеозвонок':'Звонок')+' от @'+d.name;subs.push(watch());
}))};
