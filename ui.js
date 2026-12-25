window.icon=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;
window.voice=(url,dur)=>{
  const box=document.createElement('span'),a=new Audio(url),b=document.createElement('button'),w=document.createElement('span'),t=document.createElement('em'),c=document.createElement('span');
  box.className='voice';c.className='col';w.className='wave';b.type='button';b.innerHTML=icon('play');t.textContent=clock(dur);
  for(let i=0;i<32;i++){const s=document.createElement('i');s.style.height=5+Math.abs(Math.sin(i*1.7+url.length))*18+'px';w.append(s)}
  b.onclick=()=>a.paused?a.play():a.pause();a.onplay=()=>{b.innerHTML=icon('pause');window.K?.mini?.(a)};a.onpause=()=>b.innerHTML=icon('play');
  a.ontimeupdate=()=>{const d=dur||a.duration,p=a.currentTime/d*32;[...w.children].forEach((s,i)=>s.className=i<p&&!a.ended?'p':'');t.textContent=clock(a.paused||a.ended?d:a.currentTime)};
  c.append(w,t);box.append(b,c);return box;
};
// жидкое стекло: преломление фона у краёв (Chrome/Edge; в остальных остаётся размытие)
if(navigator.userAgentData){
  const NS='http://www.w3.org/2000/svg',defs=document.createElementNS(NS,'svg');defs.style.cssText='position:absolute;width:0;height:0';document.body.append(defs);
  let n=0;
  const ro=new ResizeObserver(list=>list.forEach(({target:t})=>{
    const w=t.offsetWidth,h=t.offsetHeight;if(!w||!h)return;
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h),R=Math.min(26,h/2),E=18;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const px=i-w/2,py=j-h/2,qx=Math.abs(px)-w/2+R,qy=Math.abs(py)-h/2+R,mx=Math.max(qx,0),my=Math.max(qy,0),l=Math.hypot(mx,my);
      const sd=l+Math.min(Math.max(qx,qy),0)-R,e=Math.max(0,1+sd/E)**2,nx=l?mx/l:+(qx>qy),ny=l?my/l:+(qy>=qx),k=(j*w+i)*4;
      d.data[k]=128-Math.sign(px)*nx*e*127;d.data[k+1]=128-Math.sign(py)*ny*e*127;d.data[k+2]=128;d.data[k+3]=255;
    }
    x.putImageData(d,0,0);
    t.dataset.lg??='lg'+n++;document.getElementById(t.dataset.lg)?.remove();
    defs.insertAdjacentHTML('beforeend',`<filter id="${t.dataset.lg}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="36" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    t.style.backdropFilter=`url(#${t.dataset.lg}) blur(3px) saturate(1.8)`;
  }));
  document.querySelectorAll('.liquid').forEach(e=>ro.observe(e));
}
window.clock=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
window.round=(url,dur)=>{
  const b=document.createElement('button'),v=document.createElement('video'),t=document.createElement('em');
  b.type='button';b.className='round';v.src=url+'#t=0.1';v.playsInline=true;v.preload='metadata';t.textContent=clock(dur);
  b.onclick=()=>v.paused?v.play():v.pause();v.onplay=()=>{b.classList.add('play');window.K?.mini?.(v)};v.onpause=()=>b.classList.remove('play');
  v.ontimeupdate=()=>{const d=dur||v.duration;b.style.setProperty('--p',v.ended?0:v.currentTime/d*100);t.textContent=clock(v.paused||v.ended?d:v.currentTime)};
  b.append(v,t);return b;
};
// капля: кнопка набухает, тянется за пальцем и подпрыгивает
addEventListener('pointerdown',e=>{
  const b=e.target.closest('button,.clip');if(!b||b.matches('.tilt,.round,.fan button'))return;
  const move=m=>{const dx=Math.max(-60,Math.min(60,m.clientX-e.clientX)),dy=Math.max(-60,Math.min(60,m.clientY-e.clientY)),x=Math.abs(dx)/160,y=Math.abs(dy)/160;
    b.style.transform=`translate(${dx*.3}px,${dy*.3}px) scale(${1.12+x-y/2},${1.12+y-x/2})`};
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
    const from=b.style.transform;b.style.transform='';b.animate([{transform:from},{transform:'scale(.86,1.14)'},{transform:'scale(1.1,.92)'},{transform:'scale(.96,1.04)'},{transform:'none'}],{duration:550,easing:'ease-out'})};
  move(e);addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);
});
